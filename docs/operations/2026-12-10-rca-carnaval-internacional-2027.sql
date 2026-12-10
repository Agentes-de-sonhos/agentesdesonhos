-- Publish international Carnival offers for the agencies carrying the shared January package selection.
-- Re-running preserves agency edits and publication state.
WITH owners AS (
  SELECT agency_owner_id FROM public.offers
  WHERE slug IN ('ferias-de-janeiro-em-maragogi-2027', 'ferias-de-janeiro-em-porto-de-galinhas-2027')
    AND public.offers_module_enabled(agency_owner_id)
  GROUP BY agency_owner_id HAVING count(DISTINCT slug) = 2
), packages (slug, destination, title, description, departure, nights, hotel, installment, photos) AS (
  VALUES
    ('carnaval-2027-buenos-aires', 'Buenos Aires, Argentina', 'Carnaval 2027 em Buenos Aires', 'Passe quatro noites em Buenos Aires no Hotel El Conquistador e conheça a capital argentina em um city tour incluído no pacote.', '2027-02-05'::date, 4, 'Hotel El Conquistador', 359, '[
  {
    "id": "17688416",
    "alt": "Fachadas coloridas do Caminito, em La Boca",
    "author": "Diego Delso",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:El_caminito7_-_Buenos_Aires_-_Argentina.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/El_caminito7_-_Buenos_Aires_-_Argentina.jpg/960px-El_caminito7_-_Buenos_Aires_-_Argentina.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "79390998",
    "alt": "Puente de la Mujer em Puerto Madero",
    "author": "leonardo samrani from rosario, argentina",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Puerto_Madero_-_Puente_de_la_mujer_(44673627614).jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Puerto_Madero_-_Puente_de_la_mujer_%2844673627614%29.jpg/960px-Puerto_Madero_-_Puente_de_la_mujer_%2844673627614%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "90613195",
    "alt": "Fachada da Casa Rosada em Buenos Aires",
    "author": "The Cosmonaut",
    "license": "CC BY-SA 2.5 ca",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.5/ca/deed.en",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Casa_Rosada_fa%C3%A7ade.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Casa_Rosada_fa%C3%A7ade.jpg/960px-Casa_Rosada_fa%C3%A7ade.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb),
    ('carnaval-2027-santiago-do-chile', 'Santiago, Chile', 'Carnaval 2027 em Santiago do Chile', 'Conheça a capital chilena em um city tour e passe quatro noites no Hotel Libertador, com café da manhã.', '2027-02-05'::date, 4, 'Hotel Libertador', 471, '[
  {
    "id": "30949446",
    "alt": "Costanera Center em Santiago",
    "author": "3BRBS",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Gran_Santiago_Tower,_Views_from_San_Crit%C3%B3bal_Hill_-_Santiago_-_Chile_04.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Gran_Santiago_Tower%2C_Views_from_San_Crit%C3%B3bal_Hill_-_Santiago_-_Chile_04.jpg/960px-Gran_Santiago_Tower%2C_Views_from_San_Crit%C3%B3bal_Hill_-_Santiago_-_Chile_04.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "32641734",
    "alt": "Palacio de La Moneda em Santiago",
    "author": "Miguel hernandez",
    "license": "CC BY-SA 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Palacio_de_La_Moneda_-_miguelreflex.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Palacio_de_La_Moneda_-_miguelreflex.jpg/960px-Palacio_de_La_Moneda_-_miguelreflex.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  },
  {
    "id": "127899336",
    "alt": "Fonte de Netuno no Cerro Santa Lucía",
    "author": "Rjcastillo",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Fuente_Neptuno_en_la_Terraza_del_Cerro_Santa_Luc%C3%ADa.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Fuente_Neptuno_en_la_Terraza_del_Cerro_Santa_Luc%C3%ADa.jpg/960px-Fuente_Neptuno_en_la_Terraza_del_Cerro_Santa_Luc%C3%ADa.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"
  }
]'::jsonb)
), prepared AS (
  SELECT p.*, jsonb_build_array(
    jsonb_build_object('type', 'Aéreo', 'detail', 'Saída de São Paulo'),
    jsonb_build_object('type', 'Hospedagem', 'name', hotel, 'detail', nights || ' noites'),
    jsonb_build_object('type', 'Alimentação', 'name', 'Café da manhã'),
    jsonb_build_object('type', 'Transfer', 'name', 'Traslado'),
    jsonb_build_object('type', 'Passeio', 'name', 'City tour'),
    jsonb_build_object('type', 'Seguro', 'name', 'Seguro viagem')
  ) AS services
  FROM packages p
)
INSERT INTO public.offers (
  agency_owner_id, origin, slug, status, title, description, category, display_channels,
  destination, travel_start, nights, included_services, service_types, cover_url, destination_photos,
  price_mode, currency, price_from, price_is_cash, max_installments, installment_amount, price_note, payment_conditions
)
SELECT o.agency_owner_id, 'manual', p.slug, 'published', p.title, p.description, 'Pacotes para o Carnaval', ARRAY['ofertas'],
  p.destination, p.departure, p.nights, p.services, ARRAY(SELECT s->>'type' FROM jsonb_array_elements(p.services) s),
  p.photos->0->>'url', p.photos, 'fixed', 'BRL', round(p.installment * 10 * 0.97, 2), true, 10, p.installment,
  'Preço por pessoa em apartamento duplo. Valores calculados com base no câmbio de 02/12/2026, sujeitos a reajuste e disponibilidade sem aviso prévio. Taxas de embarque não incluídas.',
  '3% de desconto para pagamento à vista sobre o total parcelado.'
FROM owners o CROSS JOIN prepared p
ON CONFLICT (agency_owner_id, slug) DO NOTHING;
