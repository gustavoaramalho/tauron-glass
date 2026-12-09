# Tauron Glass — App V0.2

Aplicativo gerencial da Tauron Glass, hospedável no GitHub Pages. **Fase atual: leitura autenticada do catálogo em homologação**. Não há gravações nem execução comercial pelo aplicativo nesta versão.

## Publicação

Em **Settings > Pages**, escolha **Deploy from a branch**, `main`, pasta `/ (root)`. URL esperada: `https://gustavoaramalho.github.io/tauron-glass/` (somente após o GitHub Pages confirmar a publicação).

## Integração

- Supabase: projeto `tnusmsfjgkgjwxwqiyyh`, catálogo em `tauron.modelos_aparelhos`.
- O cliente usa apenas chave **publishable** pública e `supabase-js` com versão fixa. Nunca colocar chaves secretas, `service_role` nem senhas no repositório.
- Login com Supabase Auth. A view `public.catalogo_aparelhos_app` tem `security_invoker=true`, com políticas RLS na tabela de origem. Apenas usuários incluídos e ativos em `tauron.operadores_app` podem consultar o catálogo.
- Para ativar um operador, primeiro crie-o no **Supabase > Authentication > Users** (sem compartilhar senha), depois o administrador insere o `user_id` correspondente na tabela `tauron.operadores_app` com `ativo=true`, `perfil='administrador'` ou `'operador'` via ferramenta administrativa segura. A interface não oferece autoaprovação.
- A view contém apenas fabricante, modelo, categoria, preços, compatibilidades e status. Dados pessoais não são disponibilizados.
- Se o login funcionar, mas o catálogo retornar vazio, confirme a autorização do operador, as permissões da view e a configuração da Data API; não desabilite RLS.

## Situação

Este é o primeiro módulo real. Importação TAURON_IMPORT_V1, edição de aparelhos, histórico de alterações, clientes, atendimentos, PDF e indicadores estão previstos e não devem ser considerados implantados.

*O ícone SVG atual é provisório; deverá ser substituído pelo logotipo oficial com a arte original.*
