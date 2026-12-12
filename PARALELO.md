# Trabalho em paralelo

As trilhas Hoje, Financeiro e Sessões devem tratar estes arquivos como compartilhados e não editá-los:

- `src/api/types.ts`, `src/api/queryKeys.ts`, `src/lib/format.ts`, `src/lib/dates.ts`
- `src/components/*` e `src/navigation/routes.ts`
- `src/features/sessoes/activeSession.ts`, `src/features/sessoes/ActiveSessionBanner.tsx`
- `app/_layout.tsx`, `app/(tabs)/_layout.tsx`
- `__tests__/setup.ts`, `__tests__/accessibility-roles.test.ts`, `__mocks__/lucide-react-native.tsx`

Componentes disponíveis: `ItemCard`, `EmptyState`, `ErrorCard`, `Skeleton`, `MonthSwitcher`, `SegmentedControl`, `Fab`, `CategoryIcon`, `Button`, `Icon`, `IconButton`, `Screen`, `ScreenTitle`, `Text`, `Switch`, `Toast` e `ConfirmDialog`. Utilitários: formatação em `src/lib/format.ts`, datas em `src/lib/dates.ts` e `useDelayedFlag`.

Rotas tipadas:

- `sessaoNova({ modulo?, compromissoId?, titulo? })`
- `sessaoCronometro({ tipo, compromissoId?, titulo? })`
- `sessaoSalvar()`
- `lancamentoNovo({ tipo?, id?, mes? })`

API adicional do `ItemCard`: a ação `valor` aceita `valueText` (texto já formatado) e `valueTone` (`in`, `out` ou `default`); `valueText` tem prioridade sobre `value`. `ErrorCard` exige `title`, além de `detail` e `onRetry`.

Os retornos são URLs próprias para `router.push`. As telas de sessão são modais; lançamento é `transparentModal`.
