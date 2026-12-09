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
## V0.4 — Atendimentos de homologação

Fluxo de cinco etapas no aplicativo: **modelo → pacote → negociação → cliente/consentimento → confirmação de execução**. Após validação final, `public.registrar_atendimento_tauron(p jsonb)` registra cliente/aparelho/serviço numa única transação, aciona os controles existentes de custo de insumos, pós-venda e certificado e retorna o número persistido. O aplicativo **não gera PDF** nesta etapa; o número deve ser reutilizado na próxima etapa, sem consumir outro sequencial.

**Requisitos operacionais:** o serviço deve estar executado e confirmado; preço final não pode superar o preço de tabela; descontos exigem confirmação; superfície pendente exige confirmação técnica; superfície incompatível impede venda; custo dos insumos depende das áreas disponíveis; consentimento WhatsApp exige SIM/NÃO explícito; se SIM, origem é registrada. IMEI/SERIAL opcional — se informado, exigir conferência e validar IMEI. Cor e características particulares ficam no snapshot do certificado.

**Segurança e limitação:** função SQL de gravação é `SECURITY DEFINER` para executar a transação sob controle do banco e não conceder acesso direto às tabelas privadas. O acesso HTTP está restrito a usuários autenticados, e a função exige um operador com `perfil='administrador'` e `ativo=true` e ambiente igual a `homologacao`. A auditoria do Supabase sinaliza esse privilégio elevado como **WARN intencional**, exigindo revisão antes de produção. Usuários anônimos não podem executar o método; nenhum segredo administrativo está embutido no JavaScript.

### Homologação manual do atendimento

1. Abrir o aplicativo e clicar em **Novo atendimento**.
2. Selecionar **Apple iPhone 17** e **TG04** (tabela R$ 350).
3. Negociar **R$ 320** e assinalar a aprovação do desconto.
4. Informar apenas dados fictícios (nome e telefone), selecionar **Não informado** para IMEI/SERIAL, incluir cor e características se desejar. Responder explicitamente à autorização de pós-venda.
5. Informar a data do atendimento fictício, conferir tudo, confirmar execução e autorização de registro.
6. Verificar número `TG-2026-0003` **somente se o sequencial continuar em 0002 antes do teste**; o app não deve criar segundo certificado por reconsulta.
7. Repetir o cadastro idêntico e confirmar que o Supabase impede uma segunda gravação do mesmo atendimento.

O primeiro registro confirmado no navegador **é persistente no ambiente de homologação**. Não usar dados reais nem executar duplicatas durante o teste. Dois ensaios SQL reversíveis foram realizados com `ROLLBACK`; seus números e IDs não são persistidos.

## V0.5 — Menu principal e histórico de atendimentos

- Novo menu inicial com acesso a **Novo atendimento**, **Aparelhos e preços** e **Histórico de atendimentos**.
- Histórico de homologação consulta dados atuais do Supabase para o administrador autorizado.
- **Cancelar atendimento** exige motivo mínimo de 10 caracteres, checkbox e confirmação adicional no navegador.
- Cancelar é **anulação lógica**, não `DELETE`: o serviço recebe `situacao='CANCELADO'`, data, operador e motivo; certificado e número permanecem vinculados e nunca são reutilizados.
- View gerencial `public.indicadores_atendimentos_tauron` conta apenas serviços ATIVOS, excluindo cancelados de receita, descontos e custos ativos.
- A rotina automática semanal de pós-venda foi atualizada para ignorar `situacao='CANCELADO'`. A antiga tabela `tauron.pos_venda` mantém a rastreabilidade, mas cancelados não devem gerar mensagens.
- **Correção de dados preenchidos erroneamente** ainda não foi implementada; posteriormente deve ser um fluxo separado com versões/auditoria e preservação do certificado original.
- Não existe exclusão física automatizada. Se necessária para dados de demonstração, será um procedimento administrativo específico e com avaliação das dependências.
- A função administrativa de cancelamento usa privilégio SQL elevado (SECURITY DEFINER) com conferência interna de auth.uid(), administrador ativo e ambiente homologação; deve ser auditada antes de produção.
