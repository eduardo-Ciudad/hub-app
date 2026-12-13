import {
  lancamentoNovo,
  sessaoCronometro,
  sessaoNova,
  sessaoSalvar,
} from '../src/navigation/routes';

test('rotas tipadas retornam a rota pura sem parâmetros', () => {
  expect(sessaoNova()).toBe('/sessao/nova');
  expect(sessaoSalvar()).toBe('/sessao/salvar');
  expect(lancamentoNovo()).toBe('/lancamento/novo');
});

test('sessaoNova codifica parâmetros e omite valores undefined', () => {
  expect(sessaoNova({ modulo: 'ESTUDO', compromissoId: undefined, titulo: 'Café com leite' })).toBe(
    '/sessao/nova?modulo=ESTUDO&titulo=Caf%C3%A9%20com%20leite',
  );
});

test('sessaoCronometro inclui os parâmetros fornecidos', () => {
  expect(sessaoCronometro({ tipo: 'ESTUDO', compromissoId: undefined, titulo: 'Revisão' })).toBe(
    '/sessao/cronometro?tipo=ESTUDO&titulo=Revis%C3%A3o',
  );
});

test('lancamentoNovo aceita id e mes e omite tipo undefined', () => {
  expect(lancamentoNovo({ tipo: undefined, id: 'abc 123', mes: '2026-12' })).toBe(
    '/lancamento/novo?id=abc%20123&mes=2026-12',
  );
});
