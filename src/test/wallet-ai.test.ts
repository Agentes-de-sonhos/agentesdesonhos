import { describe, expect, it, vi, beforeEach } from "vitest";
const {upload,upsert}=vi.hoisted(()=>({upload:vi.fn(),upsert:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{storage:{from:()=>({upload})},from:()=>({upsert})}}));
import { validateWalletDraft, walletMissing, newWalletSavePlan, saveWalletServices, quoteToWalletDraft } from "@/lib/walletAi";
const make=()=>validateWalletDraft({destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13",questions:[],services:[{id:"hotel-1",type:"hotel",label:"Hotel",summary:"",source_ids:[],data:{hotel_name:"Hotel informado",check_in:"2027-05-07",amount:9999,commission:100}}]});
describe("Carteira por conversa",()=>{
  beforeEach(()=>{upload.mockReset();upsert.mockReset();upload.mockResolvedValue({error:null});upsert.mockResolvedValue({error:null});});
  it("exige vínculo ao cliente e destino, datas e pelo menos um serviço",()=>{
    const d=make();expect(walletMissing(d,"cliente")).toEqual([]);expect(walletMissing(d)).toContain("Selecione o cliente no cadastro.");
    expect(walletMissing({...d,destination:"",start_date:"",services:[]},"cliente")).toHaveLength(3);
  });
  it("não permite datas inválidas nem período invertido",()=>{
    expect(()=>validateWalletDraft({...make(),start_date:"2027-02-30"})).toThrow("Data inválida");
    expect(walletMissing({...make(),end_date:"2027-05-06"},"cliente")).toEqual(["A data final não pode ser anterior à inicial."]);
  });
  it("rejeita ids duplicados e tipos desconhecidos",()=>{
    const d=make();expect(()=>validateWalletDraft({...d,services:[...d.services,...d.services]})).toThrow("duplicados");
    expect(()=>validateWalletDraft({...d,services:[{...d.services[0],type:"sql"}]})).toThrow("Tipo de serviço inválido");
  });
  it("não preenche informações ausentes nem confirma reservas por suposição",()=>{
    const d=make();expect(d.services[0].data.reservation_code).toBe("");expect(d.services[0].data.reservation_status).toBe("");expect(d.services[0].data.guests).toEqual([]);
    expect(d.services[0].data).not.toHaveProperty("amount");expect(d.services[0].data).not.toHaveProperty("commission");
  });
  it("normaliza os dados para os campos da carteira sem status inventado",()=>{
    const d=validateWalletDraft({...make(),services:[{...make().services[0],data:{reservation_status:"Confirmada — texto não permitido",breakfast_included:true,wifi_included:"Sim",guest_count:2}}]});
    expect(d.services[0].data.reservation_status).toBe("");expect(d.services[0].data.breakfast_included).toBe("sim");expect(d.services[0].data.guest_count).toBe("2");expect(d.services[0].data.wifi_included).toBe("sim");
  });
  it("preserva chegada de voo no dia seguinte",()=>{
    const d=validateWalletDraft({...make(),services:[{id:"flight",type:"flight",label:"Voo",data:{segments:[{flight_date:"2027-05-07",arrival_date:"2027-05-08",departure_time:"23:30",arrival_time:"06:20"}]}}]});
    expect(d.services[0].data.segments).toEqual([{flight_date:"2027-05-07",arrival_date:"2027-05-08",departure_time:"23:30",arrival_time:"06:20"}]);
  });
  it("converte orçamento sem escrita e sem totais comerciais",()=>{
    const d=quoteToWalletDraft({destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13"},[{id:"q1",service_type:"other",option_label:"Serviço",service_data:{title:"Guia",description:"Guia em português"},amount:5000} as never]);
    expect(d.services).toHaveLength(1);expect(JSON.stringify(d)).not.toContain("5000");expect(upsert).not.toHaveBeenCalled();expect(upload).not.toHaveBeenCalled();
  });
  it("importa voos sem nomes opcionais de aeroporto e preserva nomes informados",()=>{
    const q={destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13"};
    const service={id:"flight-quote",service_type:"flight",service_data:{airline:"Companhia Teste",origin_city:"São Paulo",destination_city:"Orlando",outbound_legs:[{airport_origin:"GRU",airport_destination:"MCO",destination_airport_name:"Orlando",leg_date:"2027-05-07",flight_number:"T123"}]}};
    const d=quoteToWalletDraft(q,[service as never]);expect(d.services).toHaveLength(1);
    expect(d.services[0].data.segments).toEqual([expect.objectContaining({origin_airport:"GRU",destination_airport_name:"Orlando"})]);
  });
  it("não importa confirmação automática de uma locação apenas cotada",()=>{
    const d=quoteToWalletDraft({destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13"},[{id:"car",service_type:"car_rental",service_data:{rental_company:"Locadora Teste"}} as never]);
    expect(d.services[0].data.reservation_status).toBe("");
  });
  it("mantém todos os arquivos nos anexos e o primeiro também no voucher legado",async()=>{
    const d=make();d.services[0].source_ids=["a","b"];const plan=newWalletSavePlan();plan.tripId="trip";
    await saveWalletServices(plan,d,new Map([["a",new File(["a"],"primeiro.pdf")],["b",new File(["b"],"segundo.pdf")]]),"owner");
    const row=upsert.mock.calls[0][0][0];expect(row.attachments.map((a:{name:string})=>a.name)).toEqual(["primeiro.pdf","segundo.pdf"]);expect(row.voucher_url).toBe(row.attachments[0].url);
  });
  it("anexa o mesmo voucher a serviços diferentes com um único upload",async()=>{
    const d=make();d.services[0].source_ids=["voucher"];d.services.push({...d.services[0],id:"hotel-2"});
    const plan=newWalletSavePlan();plan.tripId="trip";
    await saveWalletServices(plan,d,new Map([["voucher",new File(["voucher"],"hotel.pdf")]]),"owner");
    expect(upload).toHaveBeenCalledTimes(1);expect(upload.mock.calls[0][0]).toMatch(/^owner\/trip\/.+\.pdf$/);
    expect(upsert.mock.calls[0][0][0].voucher_url).toBe(upsert.mock.calls[0][0][1].voucher_url);
  });
  it("retoma uma falha com os mesmos ids sem duplicar carteira, serviço ou upload",async()=>{
    const d=make();d.services[0].source_ids=["file"];
    const plan=newWalletSavePlan();plan.tripId="same-trip";const files=new Map([["file",new File(["pdf"],"voucher.pdf")]]);
    upsert.mockResolvedValueOnce({error:new Error("falhou")});
    await expect(saveWalletServices(plan,d,files,"owner")).rejects.toThrow("falhou");
    const first=upsert.mock.calls[0][0][0];await saveWalletServices(plan,d,files,"owner");
    expect(upsert.mock.calls[1][0][0].id).toBe(first.id);expect(plan.tripId).toBe("same-trip");expect(upload).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[1][1]).toEqual({onConflict:"id",ignoreDuplicates:true});
  });
  it("não grava serviços se o voucher não estiver disponível",async()=>{
    const d=make();d.services[0].source_ids=["missing"];const plan=newWalletSavePlan();plan.tripId="trip";
    await expect(saveWalletServices(plan,d,new Map(),"owner")).rejects.toThrow("não está mais disponível");expect(upsert).not.toHaveBeenCalled();
  });
});
