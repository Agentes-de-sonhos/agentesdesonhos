import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, describe, beforeEach, it, expect } from "vitest";
const {invoke,createTrip,saveServices,select}=vi.hoisted(()=>({invoke:vi.fn(),createTrip:vi.fn(),saveServices:vi.fn(),select:vi.fn()}));
vi.mock("@/components/layout/DashboardLayout",()=>({DashboardLayout:({children}:{children:React.ReactNode})=><div>{children}</div>}));
vi.mock("@/hooks/useAuth",()=>({useAuth:()=>({user:{id:"test-user"}})}));
vi.mock("@/hooks/useWalletAiStatus",()=>({useWalletAiStatus:()=>({isLoading:false,isError:false,data:{eligible:true}})}));
vi.mock("@/hooks/useTrips",()=>({useTrips:()=>({createTrip})}));
vi.mock("@/components/shared/ClientSelector",()=>({ClientSelector:({onChange}:{onChange:(x:{id:string;name:string})=>void})=><button onClick={()=>onChange({id:"test-client",name:"Cliente Teste"})}>Selecionar Cliente Teste</button>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{functions:{invoke},from:()=>({select})}}));
vi.mock("@/lib/walletAi",async importOriginal=>({...await importOriginal<object>(),saveWalletServices:saveServices}));
import CriarCarteiraIA from "@/pages/CriarCarteiraIA";
const draft={destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13",questions:[],services:[{id:"hotel",type:"hotel",label:"Hotel Teste",summary:"Hotel informado",source_ids:[],data:{hotel_name:"Hotel Teste",reservation_code:"TEST123"}}]};
function open(){render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}})}><CriarCarteiraIA/></QueryClientProvider></MemoryRouter>);}
async function start(){open();fireEvent.click(screen.getByRole("button",{name:"Começar do zero"}));fireEvent.change(screen.getByLabelText("Mensagem para a assistente"),{target:{value:"Orlando, 7 a 13 de maio de 2027, Hotel Teste"}});fireEvent.click(screen.getByRole("button",{name:"Enviar mensagem"}));await screen.findByText("Hotel informado");}
describe("Criação da carteira por chat",()=>{
 beforeEach(()=>{vi.clearAllMocks();invoke.mockResolvedValue({data:{draft,reply:"Prévia atualizada."},error:null});createTrip.mockResolvedValue({id:"same-trip"});saveServices.mockResolvedValue(1);});
 it("prepara a carteira sem gravar nada durante a conversa e exige cliente antes de salvar",async()=>{
  await start();expect(createTrip).not.toHaveBeenCalled();expect(saveServices).not.toHaveBeenCalled();expect(screen.getByRole("button",{name:"Revisar e criar carteira"})).toBeDisabled();
  fireEvent.click(screen.getByRole("button",{name:"Selecionar Cliente Teste"}));expect(screen.getByRole("button",{name:"Revisar e criar carteira"})).toBeEnabled();
  fireEvent.click(screen.getByRole("button",{name:"Revisar e criar carteira"}));expect(createTrip).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button",{name:"Confirmar e salvar carteira"}));await waitFor(()=>expect(saveServices).toHaveBeenCalledOnce());
  expect(createTrip).toHaveBeenCalledWith({client_id:"test-client",client_name:"Cliente Teste",destination:"Orlando",start_date:"2027-05-07",end_date:"2027-05-13"});
 });
 it("retoma os serviços após falha sem criar outra carteira",async()=>{
  saveServices.mockRejectedValueOnce(new Error("falha"));await start();fireEvent.click(screen.getByRole("button",{name:"Selecionar Cliente Teste"}));
  fireEvent.click(screen.getByRole("button",{name:"Revisar e criar carteira"}));fireEvent.click(screen.getByRole("button",{name:"Confirmar e salvar carteira"}));
  const retry=await screen.findByRole("button",{name:"Tentar salvar novamente"});await waitFor(()=>expect(retry).toBeEnabled());
  fireEvent.click(retry);fireEvent.click(screen.getByRole("button",{name:"Confirmar e salvar carteira"}));await waitFor(()=>expect(saveServices).toHaveBeenCalledTimes(2));expect(createTrip).toHaveBeenCalledOnce();
 });
});
