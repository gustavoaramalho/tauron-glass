# Tauron Glass — App V0.3 (homologação)

Aplicativo web instalável (PWA) da Tauron Glass. Hospedagem: GitHub Pages. Banco oficial: projeto Supabase `tnusmsfjgkgjwxwqiyyh`.

## Módulo Aparelhos

- Login por e-mail/senha Supabase Auth.
- Catálogo em tempo real (via view com `security_invoker=true` e políticas RLS).
- Administração autorizada: cadastro manual, importação de bloco `TAURON_IMPORT_V1`, edição e atualização por importação.
- Prévia obrigatória e checkbox de autorização antes de salvar.
- Preços e áreas opcionais apenas quando permitidos pelas compatibilidades. Áreas não informadas permanecem nulas.
- Preços teóricos de pacotes incompatíveis podem constar no banco, mas aparecem bloqueados na interface.
- Detecção de duplicidade por fabricante/modelo normalizados, com índice exclusivo no banco.
- Controle de versão para rejeitar edição sobre informação modificada em outra sessão.
- Histórico de criações/edições para operações realizadas após esta implantação.
- Sem botão de exclusão. Atendimentos, certificados e sequenciais existentes não são modificados por este módulo.

## Teste de homologação

1. Abrir `https://gustavoaramalho.github.io/tauron-glass/` e autenticar.
2. Buscar iPhone 17 e verificar valores TG01 R$265 e TG04 R$350.
3. Usar **Cadastrar aparelho** com fabricante/modelo fictícios, preencher compatibilidades e preços, **Conferir antes de salvar**, marcar confirmação e gravar; verificar que a lista passa a 42 aparelhos.
4. Usar **Editar aparelho** no item fictício, alterar o preço, confirmar e salvar; conferir o novo preço e a aba **Histórico**.
5. Reabrir o site e verificar persistência, depois repetir cadastro com mesmo fabricante/modelo e verificar bloqueio.
6. Testar importação de `TAURON_IMPORT_V1` — novas regras V04, versões históricas V03. **Não inserir dados privados ou senhas no bloco.**

A tabela de modelos é compartilhada pelos ambientes. Testes fictícios criados pelo aplicativo serão persistidos até uma limpeza controlada posterior. Não cadastrar aparelhos reais com preço provisório sem conferir fontes e aprovação comercial.

## Segurança

O JavaScript usa apenas chave pública `sb_publishable`. Não inserir `service_role`, secrets, senhas ou dados de clientes no GitHub. As alterações exigem login, perfil de administrador ativo, ambiente operacional em homologação e validações no PostgreSQL. Gravações são registradas na tabela privada `tauron.historico_modelos_app`. O histórico começa nesta versão, sem reconstruir alterações anteriores.

**Nota:** o servidor valida limites estruturais (nome, categoria, compatibilidade, preços, área, versão, duplicidade). O memorial financeiro V04, a comprovação da mediana de três ofertas e a conformidade comercial ainda exigem revisão pelo operador antes de confirmar. O ícone atual é provisório, não o logotipo oficial.

## Publicação

GitHub > Settings > Pages > Deploy from a branch > `main` > `/ (root)`.

Os módulos de atendimento, clientes, certificados, garantia, pós-venda e indicadores ainda serão integrados em etapas próprias.