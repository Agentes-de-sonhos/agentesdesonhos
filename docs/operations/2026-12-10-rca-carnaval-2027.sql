-- Create editable drafts for the agencies carrying the shared January package selection.
-- Re-running preserves agency edits and publication state.
WITH owners AS (
  SELECT agency_owner_id FROM public.offers
  WHERE slug IN ('ferias-de-janeiro-em-maragogi-2027', 'ferias-de-janeiro-em-porto-de-galinhas-2027')
    AND public.offers_module_enabled(agency_owner_id)
  GROUP BY agency_owner_id HAVING count(DISTINCT slug) = 2
), packages (slug, destination, title, description, departure, nights, hotel, installment, photos) AS (
  VALUES
    ('carnaval-2027-gramado', 'Gramado/RS', 'Carnaval 2027 em Gramado', 'Passe o Carnaval na Serra Gaúcha, com quatro noites em Gramado e ingresso de um dia para o Bustour.', '2027-02-05'::date, 4, 'Life Hotel Infinity', 177, '[
  {
    "id": "132459897",
    "alt": "Lago Negro em Gramado",
    "author": "Dalton Scavassa",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lago_Negro_-_Gramado_RS.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Lago_Negro_-_Gramado_RS.jpg/960px-Lago_Negro_-_Gramado_RS.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "150650725",
    "alt": "Igreja São Pedro iluminada à noite",
    "author": "Heylenny",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Par%C3%B3quia_S%C3%A3o_Pedro_em_Gramado,_RS.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Par%C3%B3quia_S%C3%A3o_Pedro_em_Gramado%2C_RS.jpg/960px-Par%C3%B3quia_S%C3%A3o_Pedro_em_Gramado%2C_RS.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "121743183",
    "alt": "Pedalinhos no Lago Negro",
    "author": "Yeuxpapilon",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lago_Negro_Gramado.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Lago_Negro_Gramado.jpg/960px-Lago_Negro_Gramado.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb),
    ('carnaval-2027-foz-do-iguacu', 'Foz do Iguaçu/PR', 'Carnaval 2027 em Foz do Iguaçu', 'Conheça Foz do Iguaçu no Carnaval, com quatro noites de hospedagem e tempo livre para explorar o destino das Cataratas.', '2027-02-06'::date, 4, 'Interludium Iguassu Convention Hotel', 265, '[
  {
    "id": "92747286",
    "alt": "Arco-íris sobre as Cataratas do Iguaçu",
    "author": "Gabrielle Patitucci",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Parque_Nacional_Igua%C3%A7u_Gabrielle_Patitucci_(05).jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Parque_Nacional_Igua%C3%A7u_Gabrielle_Patitucci_%2805%29.jpg/960px-Parque_Nacional_Igua%C3%A7u_Gabrielle_Patitucci_%2805%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "70381561",
    "alt": "Vista panorâmica das Cataratas do Iguaçu",
    "author": "carolinazanelli",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Parque_Nacional_do_Igua%C3%A7u_Cataratas_do_Igua%C3%A7u.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Parque_Nacional_do_Igua%C3%A7u_Cataratas_do_Igua%C3%A7u.jpg/960px-Parque_Nacional_do_Igua%C3%A7u_Cataratas_do_Igua%C3%A7u.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "79016119",
    "alt": "Quedas e vegetação no Parque Nacional do Iguaçu",
    "author": "Rosimar FSB",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Linda_Cataratas_do_igua%C3%A7u_,Brasil_Foz_do_Igua%C3%A7u_08.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Linda_Cataratas_do_igua%C3%A7u_%2CBrasil_Foz_do_Igua%C3%A7u_08.jpg/960px-Linda_Cataratas_do_igua%C3%A7u_%2CBrasil_Foz_do_Igua%C3%A7u_08.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb),
    ('carnaval-2027-jericoacoara', 'Jericoacoara/CE', 'Carnaval 2027 em Jericoacoara', 'Entre dunas e mar, aproveite seis noites de Carnaval em Jericoacoara.', '2027-02-07'::date, 6, 'Hotel All Blue', 339, '[
  {
    "id": "62569121",
    "alt": "Pedra Furada junto ao mar em Jericoacoara",
    "author": "Rosanetur from Rio de Janeiro, Brazil",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Pedra_Furada_de_Jericoacoara_-_Cear%C3%A1.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Pedra_Furada_de_Jericoacoara_-_Cear%C3%A1.jpg/960px-Pedra_Furada_de_Jericoacoara_-_Cear%C3%A1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "49637054",
    "alt": "Duna do Pôr do Sol vista da praia",
    "author": "Antônio Marcos Capobianco",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Jericoacoara_-_Duna_do_Por_do_Sol_-_PARQUE_NACIONAL_DE_JERICOACOARA_-_1.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Jericoacoara_-_Duna_do_Por_do_Sol_-_PARQUE_NACIONAL_DE_JERICOACOARA_-_1.jpg/960px-Jericoacoara_-_Duna_do_Por_do_Sol_-_PARQUE_NACIONAL_DE_JERICOACOARA_-_1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "121662077",
    "alt": "Praia e formação rochosa da Pedra Furada",
    "author": "HELIO BASTOS SALMON",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:04_-Pedra_Furada_-Jericoacoara-Ce_Helio_Bastos_Salmon-140722.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/04_-Pedra_Furada_-Jericoacoara-Ce_Helio_Bastos_Salmon-140722.jpg/960px-04_-Pedra_Furada_-Jericoacoara-Ce_Helio_Bastos_Salmon-140722.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb),
    ('carnaval-2027-bonito', 'Bonito/MS', 'Carnaval 2027 em Bonito', 'Aproveite cinco noites em Bonito, com voo direto saindo de São Paulo e hospedagem no Bonito Ecotel.', '2027-02-05'::date, 5, 'Bonito Ecotel', 339, '[
  {
    "id": "40322787",
    "alt": "Água cristalina e mata nas margens do Rio da Prata",
    "author": "Marcel Favery",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Rio_da_Prata.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Rio_da_Prata.jpg/960px-Rio_da_Prata.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "40121263",
    "alt": "Gruta do Lago Azul em Bonito",
    "author": "Sidney Michaluate",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Gruta_do_Lago_Azul_-_Bonito,_MS.JPG",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Gruta_do_Lago_Azul_-_Bonito%2C_MS.JPG/960px-Gruta_do_Lago_Azul_-_Bonito%2C_MS.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "1654413",
    "alt": "Piraputangas nas águas do Rio da Prata",
    "author": "David Morimoto (treez44est)",
    "license": "CC BY-SA 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:PiraputangasnoRiodaPrataBonito.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/PiraputangasnoRiodaPrataBonito.jpg/960px-PiraputangasnoRiodaPrataBonito.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb)
), prepared AS (
  SELECT p.*, jsonb_build_array(
    jsonb_build_object('type', 'Aéreo', 'detail', CASE WHEN slug = 'carnaval-2027-bonito' THEN 'Voo direto saindo de São Paulo' ELSE 'Saída de São Paulo' END),
    jsonb_build_object('type', 'Hospedagem', 'name', hotel, 'detail', nights || ' noites'),
    jsonb_build_object('type', 'Alimentação', 'name', 'Café da manhã'),
    jsonb_build_object('type', 'Transfer', 'name', 'Traslado'),
    jsonb_build_object('type', 'Seguro', 'name', 'Seguro viagem')
  ) || CASE WHEN slug = 'carnaval-2027-gramado' THEN '[{"type":"Ingressos","name":"Bustour","detail":"Ingresso de 1 dia"}]'::jsonb ELSE '[]'::jsonb END AS services
  FROM packages p
)
INSERT INTO public.offers (
  agency_owner_id, origin, slug, status, title, description, category, display_channels,
  destination, travel_start, nights, included_services, service_types, cover_url, destination_photos,
  price_mode, currency, price_from, price_is_cash, max_installments, installment_amount, price_note, payment_conditions
)
SELECT o.agency_owner_id, 'manual', p.slug, 'draft', p.title, p.description, 'Pacotes para o Carnaval', ARRAY['ofertas'],
  p.destination, p.departure, p.nights, p.services, ARRAY(SELECT s->>'type' FROM jsonb_array_elements(p.services) s),
  p.photos->0->>'url', p.photos, 'fixed', 'BRL', round(p.installment * 10 * 0.97, 2), true, 10, p.installment,
  'A partir de, por pessoa em apartamento duplo. Valores calculados em 02/12/2026, sujeitos a reajuste e disponibilidade sem aviso prévio. Taxas de embarque não incluídas.',
  '3% de desconto para pagamento à vista sobre o total parcelado.'
FROM owners o CROSS JOIN prepared p
ON CONFLICT (agency_owner_id, slug) DO NOTHING;
