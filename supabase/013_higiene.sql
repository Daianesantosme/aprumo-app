-- 013 — Higiene: funções de gatilho não precisam ser executáveis por anon/authenticated.
revoke execute on function public.carimba_avaliacao() from public, anon, authenticated;
revoke execute on function public.carimba_semana() from public, anon, authenticated;
revoke execute on function public.protege_sessao() from public, anon, authenticated;
