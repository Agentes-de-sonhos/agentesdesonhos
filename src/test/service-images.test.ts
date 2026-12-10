import { describe, it, expect } from 'vitest';
import { removeServiceImage } from '@/lib/serviceImages';
describe('Remoção de foto do serviço da carteira', () => {
  it('remover a última foto da lista também limpa a capa antiga, para ela não voltar', () => {
    expect(removeServiceImage('old.jpg', ['a.jpg'], 'a.jpg')).toEqual({ image_url: null, image_urls: [] });
  });
  it('remover a foto que era a capa passa a capa para a próxima', () => {
    expect(removeServiceImage('a.jpg', ['a.jpg', 'b.jpg'], 'a.jpg')).toEqual({ image_url: 'b.jpg', image_urls: ['b.jpg'] });
  });
  it('remover outra foto mantém a capa', () => {
    expect(removeServiceImage('a.jpg', ['a.jpg', 'b.jpg'], 'b.jpg')).toEqual({ image_url: 'a.jpg', image_urls: ['a.jpg'] });
  });
  it('serviço só com a capa antiga fica sem foto', () => {
    expect(removeServiceImage('old.jpg', [], 'old.jpg')).toEqual({ image_url: null, image_urls: [] });
  });
});
