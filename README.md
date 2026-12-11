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
- Cancelar marca o serviço como `situacao='CANCELADO'`, registra data, operador e motivo, e exclui o certificado fictício; seu número não será reutilizado. A limpeza definitiva de V0.6 é uma segunda operação administrativa independente.
- View gerencial `public.indicadores_atendimentos_tauron` conta apenas serviços ATIVOS, excluindo cancelados de receita, descontos e custos ativos.
- A rotina automática semanal de pós-venda foi atualizada para ignorar `situacao='CANCELADO'`. A antiga tabela `tauron.pos_venda` mantém a rastreabilidade, mas cancelados não devem gerar mensagens.
- **Correção de dados preenchidos erroneamente** ainda não foi implementada; posteriormente deve ser um fluxo separado com versões/auditoria e preservação do certificado original.
- A exclusão física é limitada aos atendimentos de homologação já cancelados e exige prévia e confirmação na V0.6.
- A função administrativa de cancelamento usa privilégio SQL elevado (SECURITY DEFINER) com conferência interna de auth.uid(), administrador ativo e ambiente homologação; deve ser auditada antes de produção.

## V0.6 — Limpeza definitiva de homologação

A opção **Histórico de atendimentos → atendimento cancelado → Excluir dados fictícios definitivamente** foi adicionada, exclusivamente para administradores autorizados e enquanto `ambiente_operacional = homologacao`.

Fluxo: cancelamento normal → exclusão do certificado fictício sem reutilizar número → prévia das dependências → marcar um único checkbox de confirmação → clicar em excluir → execução transacional no servidor. O aplicativo fornece internamente o identificador de confirmação esperado pelo banco; o usuário não precisa digitá-lo.

A operação `public.limpar_atendimento_homologacao_tauron` exclui o atendimento cancelado e sua linha de pós-venda, e exclui aparelho de cliente e cadastro do cliente **somente se não forem compartilhados** com outros registros. Interrompe a exclusão se houver certificado existente ou renovação vinculada. Preserva modelos comerciais, outros atendimentos e configurações. A tabela privada `tauron.numeros_certificados_descartados` conserva somente ambiente, número, data e operador, sem nome, telefone ou detalhes financeiros. O contador `tauron.sequencial_certificados` continua inalterado; números não são reutilizados.

Somente registros previamente cancelados são elegíveis; serviços ativos e dados de produção não podem ser apagados por este recurso. Exclusão física é irreversível. Para correções em serviços reais, usar futuro fluxo de retificação em vez de limpeza.

A API oferece a consulta de prévia `public.previa_limpeza_atendimento_tauron` e a operação administrativa restrita `public.limpar_atendimento_homologacao_tauron`; ambas exigem `auth.uid()` com administrador ativo. Essas funções usam privilégios elevados apenas após autorização interna e exigem auditoria antes de produção.

Teste reversível de limpeza executado em transação `ROLLBACK`; os dados reais da homologação permanecem até autorização e confirmação pelo app.

## V0.7 — Certificados em PDF e compartilhamento

**Fluxo de atendimento**: depois que o Supabase conclui a transação de atendimento e cria o certificado, o aplicativo consulta o certificado persistido por `servico_id`, mostra o número original e oferece **Baixar PDF / Compartilhar arquivo / WhatsApp / E-mail**. Se a consulta ou a geração do PDF falhar, o atendimento e seu número já persistidos não mudam; o documento pode ser recuperado no menu **Certificados de garantia**.

**Módulo Certificados**: view `public.certificados_tauron_app` com `security_invoker=true`, somente `authenticated`, apoiada em RLS das tabelas do schema `tauron`. Lista apenas certificados de atendimentos ativos em `homologacao`, com filtro local por número, cliente e aparelho e opção para baixar primeira/segunda via. O PDF é recriado do mesmo `dados_emissao` persistido, não é um novo certificado; nenhuma operação de escrita ocorre ao gerar segunda via.

**Modelo visual e texto**: recriação programática de duas páginas em fundo marfim a partir do certificado homologado `Tauron_Certificado_TG-2026-0001_HOMOLOGACAO.pdf`, cujo emblema original foi extraído para `certificate-logo.js`. Mantém as seções de tecnologia, cuidados, limites, cobertura, exclusões, garantia de 6 meses, contato e direitos legais. **Não é um preenchimento pixel-a-pixel do PDF modelo**: trata-se de uma versão vetorial adaptada ao navegador, sujeita a conferência visual e textual antes de produção. O conteúdo gerado traz marca permanente `HOMOLOGAÇÃO • SEM VALIDADE COMERCIAL` e não inclui QR code, verificação ou preços.

**Compartilhamento**: em dispositivos com `navigator.canShare({files:[pdf]})`, Compartilhar arquivo permite escolher WhatsApp, e-mail ou outro app, com PDF anexado pelo sistema operacional. Botões WhatsApp e E-mail universais preparam uma mensagem e fazem o download do PDF; **não é possível incluir automaticamente o anexo em links `wa.me` ou `mailto:`**. O operador deve anexá-lo manualmente nesses casos. PDF é produzido no browser com jsPDF 2.5.2 e não é armazenado em um novo bucket ou banco.

**Limitações antes da homologação**: verificar visualização em desktop e celular, margens/acentuação/fontes e compartilhamento nativo em aparelho real; revisar termos contratuais da garantia para uso comercial, revisar o desempenho e a segurança do carregamento CDN do jsPDF. O app é homologação, os dados são fictícios, e o envio a clientes reais não está autorizado nesta fase.

## V0.7.1 — Correção de PDF e simplificação de compartilhamento

Na V0.7 o PDF tinha **JPEG inválido embutido**, extraído de base64 incorreto, o que podia ocasionar falha de renderização em leitores como Adobe Acrobat (a imagem do cabeçalho não aparecia). V0.7.1 substituiu o recurso por JPEG válido do **certificado oficial aprovado**. O binário incorporado teve comprimento e checksum FNV-1a confrontados com o arquivo JPEG fonte (1.114 bytes, `0x968e6c62`), e a proporção do logotipo foi preservada no PDF.

A interface oferece somente **Baixar PDF** e **Compartilhar**. Ao clicar em Compartilhar, aparecem as opções **WhatsApp** e **E-mail**. Em navegadores, estes canais ainda exigem que o PDF baixado seja anexado manualmente, pois os links `wa.me` e `mailto:` não aceitam anexos binários.

**Homologação pendente**: refazer o download no app após `Ctrl+F5`, inspecionar o PDF no Adobe Acrobat e verificar o emblema e as duas páginas. O arquivo antigo baixado antes da correção permanece defeituoso; deve ser descartado. Nenhum atendimento ou certificado foi alterado no Supabase.

## V0.7.3 — Emblema do certificado em alta qualidade

O usuário identificou pixelização do logotipo no PDF de homologação. A correção foi executada no repositório: imagem original extraída como XObject do PDF aprovado de 2 páginas (fonte de 1.175 × 1.170 px); exportação para JPEG otimizado com **480 × 478 px**, preservando o desenho oficial completo sem recriação. O módulo `certificate-logo.js` agora contém a imagem nítida, e `certificate.js` calcula automaticamente as dimensões do emblema a partir de `getImageProperties`, mantendo proporção na página 1 e página 2. As URLs dos módulos receberam novos parâmetros de versão para invalidar o cache. Verificação automática: conteúdo incorporado idêntico ao arquivo validado, sintaxe do JavaScript íntegra, chamadas e proporções corretas. Conferência visual no Adobe Acrobat após atualização do navegador ainda depende do teste manual. A correção não altera Supabase, sequenciais nem certificados.

## V0.7.6 — Certificados imutáveis e modelo PDF oficial

**Diagnóstico confirmado:** `tauron.certificados` originalmente armazenava número, snapshot `dados_emissao` e versão `V01-marfim`, mas NÃO guardava um arquivo PDF. O antigo `certificate.js` recriava o documento em cada download, introduzindo inconsistências de marca. Esse caminho não é mais usado pelo aplicativo.

**Novo fluxo:** O bucket privado do Supabase Storage `tauron-certificados` recebe `homologacao/<id-do-certificado>.pdf`. Após concluir um atendimento, o aplicativo recupera o registro, preenche uma única vez o **PDF oficial aprovado original de duas páginas** por meio de `pdf-lib`, grava o arquivo no bucket sem sobrescrever e verifica que a gravação foi concluída. **Download, compartilhamento e segunda via recuperam o mesmo objeto, sem redesenhar o documento e sem consumir sequencial.** Cancelamento remove o PDF do Storage além do certificado cadastral, mantendo número descartado.

**Modelo aprovado:** arquivo exato `Tauron_Glass_Certificado_e_Garantia - Aprovado.pdf`, SHA-256 `8e155ff8763feed149f9e7ba4fc61f9459ca678625516283c13b40039ce7ca97`. Para preservar o logotipo, borda, fonte e condições de garantia, esse PDF inteiro é usado como base; **não é recriado por jsPDF**. Em homologação, a primeira configuração usa o campo "Registrar modelo PDF oficial" no menu Certificados. A operação verifica o hash e só aceita o documento aprovado. O modelo é armazenado privadamente em `homologacao/modelo-oficial.pdf`, também com acesso exclusivo ao administrador autorizado.

**Migração dos dois certificados históricos:** `TG-2026-0001` e `TG-2026-0002` já possuem o registro, mas não arquivo; a primeira solicitação de download gera e arquiva o PDF oficial uma única vez, e as seguintes servem a mesma versão. Nunca cria novo atendimento ou certificado nessa migração. A falta temporária de modelo ou falha de upload não apaga número nem atendimento.

**Segurança:** buckets privados; acesso apenas a administradores com sessão autenticada e RLS no `storage.objects`. Não há service-role no navegador. Uso em homologação exclusivamente. Requer teste final no navegador após o cadastro do modelo, e auditoria de permissões antes da produção.

## V0.7.7 — Modelo aprovado incorporado e arquivamento automático

**Correção após erro `Falha ao consultar arquivo armazenado: {}`:** não fazer `download()` antes de verificar se o objeto existe. A aplicação usa `storage.list('homologacao', {search: '<cert-id>.pdf'})`, distingue ausência de arquivo de erro de permissão e só então decide entre gerar/arquivar ou recuperar. `download()` passa a ser chamado apenas em objetos existentes.

**Nenhum upload manual do modelo:** `approved-master.js` contém o PDF oficial previamente aprovado, com duas páginas e logotipo transparente, extraído da versão aprovada e otimizado sem recriar elementos. O hash SHA-256 de `tauron_master_tiny_350.pdf`, usado como base, é `761b4a257de5719e74ce8a4dc8260046b1662ce9ec28714b84966586221ab29f`, verificado antes da personalização. A seção "Registrar modelo PDF oficial" foi retirada da interface.

**Atendimento completo:** após gravar o atendimento e emitir o número no Supabase, `fetchResultCertificate` chama `archiveCertificateOnce`: se não existir o PDF do `certificado.id`, personaliza uma cópia do PDF aprovado, faz `upload(upsert:false)` ao bucket privado `tauron-certificados/homologacao/<certificado.id>.pdf`, reconfirma e recupera a versão arquivada. `download`, `compartilhar` e `segunda via` usam a mesma chave e os mesmos bytes, sem incrementar o sequencial.

**Homologação pendente no navegador:** efetuar um novo atendimento fictício até sua conclusão e confirmar a criação do arquivo no Storage; baixar, voltar ao Menu principal → Certificados e baixar segunda via, comparando o tamanho e hash dos PDFs. Os atendimentos antigos podem ser arquivados na primeira solicitação de download.

## V0.7.10 — Limpeza de PDFs órfãos após exclusão de atendimento

Foi diagnosticado que o atendimento fictício TG-2026-0004 teve registros do serviço, cliente, aparelho, pós-venda e certificado excluídos, mas o arquivo `homologacao/5b6acf58-d6b4-4979-a424-e4c0579aba90.pdf` ficou no bucket `tauron-certificados` (1.573.376 bytes). O motivo foi a política SELECT de Storage, que dependia de um registro de certificado já excluído; a chamada de remoção pós-cancelamento deixou de conseguir acessar o PDF.

A política SELECT foi corrigida para permitir ao administrador autenticado consultar também os PDFs órfãos do diretório privado `homologacao/`, sem abrir acesso público; a política DELETE continua restrita ao administrador. **Nunca utilizar SQL DELETE em `storage.objects` para remover arquivos**, pois não remove o conteúdo físico: a exclusão deve ser feita pela API `storage.remove()`.

Foi adicionado um painel em Histórico de atendimentos que procura PDFs `homologacao/<uuid>.pdf` sem certificado ativo, valida a lista antes da exclusão e requer um checkbox. Não inclui `homologacao/modelo-oficial.pdf` e preserva PDFs associados aos certificados ativos. Após excluir via Storage API, verifica novamente a listagem e informa o resultado. Isso funciona mesmo quando o atendimento já foi apagado do histórico.

**Limitação operacional desta correção:** a publicação da ferramenta e a consulta RLS foram testadas, mas o PDF órfão de TG-2026-0004 permanece até o administrador executar a exclusão no próprio app. A operação não é executada por SQL nem por uma ferramenta sem API Storage.

## V0.7.11 — Exclusão integrada de PDF (sem etapa adicional)

**Regra homologada no código:** ao confirmar o cancelamento pelo checkbox, o app chama `cancelar_atendimento_tauron`, recebe `certificado_id_cancelado` (guardado também em `tauron.servicos`) e remove o PDF correspondente no mesmo fluxo pela API Supabase Storage. A interface só apresenta sucesso após a remoção/checagem; se ocorrer falha de Storage, informa que o atendimento foi cancelado mas o PDF precisa de nova tentativa. **Na limpeza definitiva do registro**, o app verifica e remove novamente qualquer PDF remanescente ANTES de apagar o serviço/cliente/aparelho; se o Storage falhar, a exclusão definitiva é bloqueada para evitar objetos órfãos.

O painel extra `Arquivos de certificados excluídos → Excluir PDFs órfãos` da V0.7.10 foi retirado. Não há mais confirmação separada para PDF: só a confirmação do atendimento. Somente administradores ativos no ambiente de homologação podem excluir. A política de DELETE em Storage não permite apagar PDFs de certificados que continuem ativos, e o modelo `homologacao/modelo-oficial.pdf` fica protegido. O número usado continua reservado.

**Testes:** função SQL de cancelar e limpar validada em uma transação reversível; verificação final: TG-2026-0004 não existe mais como serviço, cliente ou certificado, seu PDF foi excluído e o número continua reservado. Os dois certificados históricos TG-2026-0001 e TG-2026-0002 permanecem intactos. O fluxo completo de UI + Storage para uma próxima exclusão ainda requer homologação no navegador; não criar dados reais para ensaio.

## V0.7.13 — Compartilhamento com PDF anexado, sem download manual

**Mudança no fluxo do atendimento e no módulo Certificados:** nas opções `Compartilhar → WhatsApp / E-mail` o aplicativo agora prepara em memória um objeto `File` construído **com os bytes do certificado arquivado no Supabase** (`archiveCertificateOnce`). Ao selecionar a via de envio, utiliza `navigator.canShare({files:[file]})` e chama `navigator.share({files:[file],title,text})` imediatamente no clique (sem espera de rede), preservando a ativação do usuário exigida pela Web Share API. A folha de compartilhamento do sistema permite selecionar WhatsApp ou aplicativo de e-mail instalado; o operador escolhe destinatário e confirma o envio.

**Limitações importantes:** a API Web Share não permite que um site force a escolha de WhatsApp ou de um cliente de e-mail. As opções de WhatsApp/E-mail na UI indicam qual app selecionar no compartilhamento nativo. Em alguns navegadores de desktop, `navigator.share` / `navigator.canShare({files})` não estão disponíveis; nesses casos o app mostra um aviso, **não abre `wa.me` nem `mailto:` sem anexo**, e não obriga um download manual. Para enviar com anexo automaticamente nesses ambientes será necessária integração autenticada específica (provedor de e-mail e/ou API oficial do WhatsApp) com consentimentos e controle de acesso. O compartilhamento nativo não garante que o destinatário enviou de fato a mensagem: a conclusão depende do aplicativo escolhido.

**Pré-carregamento:** os arquivos são preparados no momento em que o usuário seleciona um certificado no histórico ou quando o atendimento é concluído. As opções de envio permanecem desabilitadas até o preparo concluir. O arquivo não é salvo na galeria nem na pasta de downloads para compartilhamento; permanece apenas em memória da página. A opção independente `Baixar PDF` permanece disponível para download voluntário.

**Verificações:** compilação JavaScript, IDs dos elementos e teste simulado da chamada síncrona de `navigator.share` com `File` pronto; bloqueio de envio em dispositivos sem a API. Homologação real de WhatsApp/E-mail ainda depende do teste no celular ou em um sistema com Web Share de arquivos disponível.

## V0.7.14 — Compartilhar em um toque

Homologação no celular confirmou que o compartilhamento nativo já apresenta as opções de WhatsApp, e-mail e outros apps. O submenu intermediário "WhatsApp"/"E-mail" foi retirado da tela de conclusão do atendimento e do módulo Certificados: **Baixar PDF** e **Compartilhar** são as únicas ações. O botão Compartilhar abre diretamente `navigator.share({files:[pdf]})` quando o PDF arquivado já foi preparado em memória e o navegador oferece `navigator.canShare({files:[pdf]})`. Não baixa o PDF e não faz nova emissão nem consome sequencial. Compartilhamento sem anexo é bloqueado. A operação é validada em um único clique, sem chamadas de rede antes de abrir a janela nativa.

**Computador/WhatsApp Web:** navegadores de desktop podem não disponibilizar o compartilhamento nativo de arquivos. Abrir `wa.me` não adiciona um arquivo PDF e não é um substituto. Para compartilhamento direto pelo navegador de desktop será necessária uma integração específica com um provedor de envio compatível, sem garantir anexos pelo WhatsApp Web comum. Nenhuma configuração de Supabase ou dado de atendimento foi modificada nesta versão.

## V0.7.15 — Cancelamento no celular: motivo curto e erro visível

**Diagnóstico:** o botão "Confirmar cancelamento" parecia não responder porque o texto de teste `teste` tinha cinco caracteres, abaixo do antigo mínimo de dez. A mensagem era apresentada no início do Histórico, fora da região visível do formulário móvel.

**Correção:** a interface exige cinco caracteres em `homologacao`, mantém checkbox obrigatório e mostra feedback de validação e erros do Supabase imediatamente abaixo do campo `cancel-reason`, rolando até a mensagem. O servidor também foi atualizado: função `public.cancelar_atendimento_tauron` aceita 5–500 caracteres em homologação, e a restrição `tauron.servicos.servicos_cancelamento_consistente` exige no mínimo cinco em homologação e dez nos demais ambientes. Nenhum serviço de produção foi modificado. A exclusão continua restrita ao administrador e executada somente em homologação.

**Validações:** transação reversível no Supabase confirmou que o motivo exato `teste` cancela o atendimento e o registro de certificado sem erros; `ROLLBACK` restaurou integralmente o TG-2026-0006. Teste simulado do evento de clique confirmou que `cancelSelected` invoca a RPC quando o motivo tem cinco caracteres e o checkbox está marcado. O TG-2026-0006 permanece ativo para homologação real no navegador.

## V0.7.16 — Navegabilidade da etapa 3 do Novo atendimento

Retirados os dois checkboxes `service-discount-approved` e `service-compat-approved` da etapa 3 "Negociação e compatibilidade", assim como suas referências de reset, seleção de pacote, validação e serialização. A etapa 3 mantém preço de tabela, valor final, desconto em reais e %, cálculo de insumos e aviso de compatibilidade pendente.

**Não remover os controles comerciais:** a etapa 3 continua bloqueando preço final zero, negativo ou superior à tabela, pacotes com incompatibilidade conhecida e pacotes sem custo de insumos calculado. Pacotes com compatibilidade *pendente* continuam visíveis, com aviso de que exigem conferência técnica; não se presume compatibilidade. A etapa 5, que já possui um checkbox obrigatório de conferência e conclusão, passou a afirmar explicitamente a aprovação do valor final negociado (inclusive desconto) e a conferência técnica das superfícies aplicadas. Só após essa confirmação o app envia os sinalizadores exigidos pelo Supabase `desconto_autorizado` (quando houver desconto) e `compatibilidade_confirmada` (quando houver superfície pendente). A função de gravação e as políticas do Supabase permanecem inalteradas. O resumo da etapa 5 identifica compatibilidade pendente.

Verificações: sintaxe JavaScript, IDs do HTML, ausência de referências aos dois checkboxes removidos e testes simulados de aprovação de preço com desconto, pendência compatível mediante etapa final e rejeição de preço fora dos limites, incompatibilidade conhecida e custo de insumos ausente. Nenhum atendimento, certificado ou sequencial foi gravado.

## V0.7.17 — Corrigir HTML antigo em cache: checkboxes da etapa 3

A imagem de homologação do celular mostrou as caixas "Confirmo que o desconto foi autorizado" e "Confirmei a compatibilidade" mesmo depois da V0.7.16. Revisão do repositório confirmou que as caixas e suas referências já não existiam na versão atual, indicando que a página renderizada pelo dispositivo ainda usava HTML antigo (possivelmente cache de navegador ou propagação do GitHub Pages).

Para fornecer um endereço novo sem HTML anterior em cache, foi publicada uma entrada independente `tauron-v017.html`, com o mesmo conteúdo de `index.html` na versão V0.7.17 e script `app.js?v=29`. A entrada padrão também foi atualizada. Sem mudanças de banco, de preços ou de atendimento. O aviso informativo de compatibilidade pendente continua visível, mas nenhum checkbox de autorização é exibido na etapa 3. A única aprovação é feita na etapa final.

Conferência de arquivos do repositório: `index.html` e `tauron-v017.html` idênticos, nenhum campo `service-discount-approved` ou `service-compat-approved` em HTML ou JavaScript; versão `V0.7.17` e referência ao JS `v=29` corretas. O endereço público /tauron-glass/tauron-v017.html depende da publicação do GitHub Pages, cuja resposta HTTP não pode ser verificada pelo ambiente atual.

## V0.7.19 — Painel Gerencial (faturamento, ticket, aparelhos, distribuição percentual)

**Escopo aprovado:** painel exclusivamente de receitas e volume; **não apresenta custos de insumos, despesas, margens, lucros ou resultados estimados**. Uma quinta opção **Painel Gerencial** foi incluída no Menu Principal para administradores ativos. O novo módulo oferece seleção de ano e mês, cartões para o mês escolhido e o acumulado do ano (faturamento, ticket médio e número de aparelhos atendidos), dois gráficos de barras horizontais com a distribuição percentual de TG01, TG02, TG03 e TG04, e uma tabela com os 12 meses e uma linha anual. Selecionar o nome de um mês na tabela atualiza o detalhamento sem nova consulta. Layout responsivo para celular, tabela com rolagem horizontal.

**Fonte e fórmulas:** RPC `public.painel_gerencial_tauron(p_ano integer)` lê somente `tauron.servicos`, com `ambiente='homologacao'`, `situacao='ATIVO'` e `execucao_confirmada=true`, agrupada por `data_aplicacao` (não pela criação do atendimento). Cada atendimento concluído corresponde a **uma aplicação de aparelho**; faturamento é `SUM(valor_cobrado)`, ticket médio é `ROUND(SUM(valor_cobrado)/COUNT(*),2)`, e participação por pacote em porcentagem é `ROUND(100*COUNT(pacote)/COUNT(total),1)`. Em meses vazios, os indicadores são zero. O acumulado anual inclui todos os meses do ano escolhido, não a média simples dos tickets mensais. Cancelamentos e limpezas definitivas deixam de contar automaticamente porque já não há atendimento ativo. A função retorna apenas agregados, sem dados pessoais.

**Segurança:** a função é leitura agregada sem DML; `SECURITY DEFINER` já contém verificação explícita de `auth.uid()`, perfil de administrador ativo e ambiente operacional de homologação. `EXECUTE` revogado de `PUBLIC` e `anon`, liberado a `authenticated` com checagem de perfil dentro da função. O cliente usa chave pública de Supabase; não há credenciais secretas no repositório nem novos acessos de escrita.

**Testes executados:** consulta com operador autenticado de homologação para 2026 retornou 12 meses; dezembro e ano acumulado: dois atendimentos, R$ 530,00 de faturamento, ticket R$ 265,00, um TG03 (50%) e um TG04 (50%). Ano 2027 sem registros retornou 12 meses com zero. Operador não autorizado foi bloqueado. O JavaScript do painel passou nos testes simulados de montagem dos 12 meses, linha anual, três indicadores, quatro barras, mudança do mês e ausência de custo. Todas as demais áreas do aplicativo permanecem inalteradas.

**Publicação:** `index.html`, `tauron-v017.html`, `tauron-v018.html` e entrada de cache novo `tauron-v019.html` apontam para a mesma V0.7.19, usando `app.js?v=31` e `style.css?v=09`. A resposta HTTP do GitHub Pages não pôde ser verificada por este ambiente, então a interface no celular requer uma conferência de homologação.

## V0.7.20 — Médias mensais no acumulado e gráficos de colunas

**Escopo solicitado:** no acumulado do ano manter faturamento, ticket médio anual e quantidade de aparelhos; adicionar **faturamento médio mensal** e **ticket médio mensal**. Ambos calculados apenas sobre os meses do ano selecionado que possuem aplicações ativas registradas, excluindo meses vazios do denominador:

- `faturamento_medio_mensal = soma(faturamento dos meses com serviços) / quantidade de meses com serviços`.
- `ticket_medio_mensal = soma(ticket médio de cada mês com serviços) / quantidade de meses com serviços` — **média aritmética dos tickets mensais**, diferente do ticket médio anual ponderado por aplicação (`soma(faturamento anual)/total de aplicações anual`).
- Sem registros no ano: médias e acumulados zerados.

A visualização da tabela grande com os 12 meses foi removida. Entraram, nesta ordem, **gráfico de colunas de faturamento por mês (jan–dez)**, **gráfico de colunas de quantidade de aplicações por mês (jan–dez)** e, por último, o **gráfico de distribuição percentual por pacote já existente**, com visão anual e do mês selecionado. O usuário pode tocar em uma coluna para atualizar o mês e os indicadores de destaque. Para o celular, os gráficos usam rolagem horizontal e indicam o valor de cada coluna; meses sem serviços aparecem com valor zero.

**Fonte de dados:** a mesma RPC somente leitura `public.painel_gerencial_tauron(p_ano)` da V0.7.19, sem alterações no banco ou nos acessos, mantendo filtro `ambiente='homologacao'`, `situacao='ATIVO'`, `execucao_confirmada=true` e agrupamento pela `data_aplicacao`. Nenhum custo, despesa, margem ou lucro entrou no painel.

**Validação:** conferido que dezembro/2026 da base de homologação continua com 2 aplicações, R$ 530,00 de receita e R$ 265,00 de ticket, sendo o único mês com movimento. Teste independente de médias com dois meses fictícios (faturamentos R$ 200 e R$ 500, tickets R$ 100 e R$ 500) produziu faturamento médio mensal R$ 350 e ticket médio mensal R$ 300, enquanto o ticket anual ficou R$ 233,33. Também foram testados ano sem registros, 12 barras em cada gráfico, clique nas colunas e comportamento das barras de zero.

**Publicação:** `index.html`, `tauron-v017.html`, `tauron-v018.html`, `tauron-v019.html` e a entrada independente `tauron-v020.html` sincronizados na versão `V0.7.20`, usando `app.js?v=32` e `style.css?v=10`. A conferência final na interface do celular permanece para homologação. Não houve DML ou modificação de dados reais de atendimento.

## V0.7.21 — Módulo Clientes: consulta e edição cadastral

**Funcionalidade solicitada:** nova opção **Clientes** no Menu Principal, exclusiva de administrador. Consulta de clientes já existentes por nome, telefone (dígitos) ou e-mail, sem criação de registros duplicados. Ao clicar no nome do cliente, a ficha apresenta duas ações: **Consultar histórico de atendimentos** e **Editar dados cadastrais**.

**Histórico:** mostra registros de serviços associados ao cliente por meio de `tauron.aparelhos_clientes`, incluindo número do certificado (ou número reservado em cancelamento), fabricante/modelo, pacote, data da aplicação, valor, garantia e situação do serviço. Cancelados são identificados e não possuem certificado válido. Nenhuma consulta do histórico altera atendimento, preço ou certificado.

**Edição:** campos de nome, telefone e e-mail (opcional). O campo `tauron.clientes.email` foi criado como `text` anulável. A edição exige validação de nome, telefone e e-mail, conferência das diferenças, checkbox final e confirmação. A função `public.atualizar_cliente_tauron` atualiza apenas `nome`, `telefone`, `email` e `versao_cadastro`; não altera autorizações de pós-venda, dados de aparelho, atendimentos, certificados ou seus PDFs arquivados. Previne duplicação exata de nome+telefone de outro cliente e grava apenas diferenças reais. `versao_cadastro` (iniciado em 1) impede sobrescrita por edições simultâneas. `tauron.historico_edicoes_clientes` guarda auditoria de antigo/novo, campos e operador, com RLS sem políticas de acesso direto, e `ON DELETE CASCADE` para acompanhar a eventual exclusão definitiva de um cliente fictício.

**Segurança:** novas RPCs `public.listar_clientes_tauron(text)`, `public.detalhar_cliente_tauron(uuid)` e `public.atualizar_cliente_tauron(uuid,text,text,text,bigint)` checam `auth.uid()` ativo e perfil administrador, além de `ambiente_operacional=homologacao` e cliente com `ambiente='homologacao'`. `PUBLIC` e `anon` não têm EXECUTE; `authenticated` só pode usar as operações após a validação do operador na função. Pesquisa traz no máximo 100 clientes, exibindo total de resultados e sugestão de refinar filtro quando aplicável. Operações sensíveis ocorrem em RPC parametrizada, com auditoria transacional; não há atualização direta de registros do navegador.

**Testes:** consulta de listagem e histórico com autenticado administrador; bloqueio de acesso não autorizado; alteração fictícia de e-mail testada em transação reversível com `ROLLBACK` (preservação de 2 serviços e 2 certificados); rejeição de e-mail inválido e tentativa de editar com versão desatualizada; testes simulados de UI com seleção de cliente, consulta do histórico, comparação de campos, confirmação de edição, recarga do cadastro e atualização da lista. Base ao final: 2 clientes fictícios, 2 serviços ativos e 2 certificados; e-mails de teste não persistidos e auditoria vazia.

**Publicação:** entradas `index.html`, `tauron-v017.html` até `tauron-v020.html` sincronizadas com `tauron-v021.html`, todas na V0.7.21 (`app.js?v=33`, `style.css?v=11`). Homologação real da navegação no celular ainda necessária.

**Escopo futuro:** não foi implementada criação avulsa de clientes sem atendimento, envio de e-mails ou alteração de autorização de pós-venda. O cadastro de um cliente novo continua realizado no fluxo **Novo atendimento**. O e-mail cadastral é opcional e não atualiza retroativamente certificados já emitidos.

## V0.7.23 — E-mail opcional no atendimento e Pós-venda no aplicativo

**Etapa 4 — Novo atendimento:** o formulário passou a oferecer **E-mail (opcional)**. Campo não é obrigatório. Se preenchido, o aplicativo valida o formato e envia `email` no JSON da RPC `public.registrar_atendimento_tauron(jsonb)`. A função valida novamente no banco, salva o e-mail de clientes novos ou, quando cliente existente ainda não tinha e-mail, preenche e audita a inclusão; se o cliente já tiver outro e-mail cadastrado, exige correção no módulo Clientes antes de gravar, evitando atualização silenciosa de contato. Se deixado vazio, não apaga e-mail existente. Nenhuma regra de preço, sequencial, certificado, execução ou autorização de pós-venda foi flexibilizada.

**Novo módulo Pós-venda:** opção própria no Menu Principal e link no módulo Clientes. Consulta via `public.listar_pos_venda_tauron(date)`, exclusivamente admin/homologação e somente dados de clientes com autorização válida, data de autorização registrada e sem revogação. Três listas:
- **Elegíveis:** atendimento ativo, executado, sem renovação vinculada, ainda não contatado, com 12 meses completados ou na janela que começa 30 dias antes da data de renovação recomendada. Exibe WhatsApp e botão de registro.
- **Próximos:** contato ainda não permitido, com informação de início de elegibilidade, sem ação de envio.
- **Contatados:** atendimentos com contato registrado e resultado, mantendo controle contra repetição.

**WhatsApp:** o botão abre texto personalizado na conversa do WhatsApp/WhatsApp Web (`wa.me`) via interação explícita, sem autoenvio. A abertura da janela **não marca** contato como realizado. Para registrar, o operador deve informar canal (`whatsapp`, `telefone`, `email`, `outro`), resultado (mensagem enviada, respondeu, sem resposta, interessado, não interessado), observação opcional e confirmar em checkbox que o contato de fato ocorreu. `public.registrar_contato_pos_venda_tauron(uuid,text,text,text)` revalida autorização, data atual, exclusividade e status antes de atualizar a linha já existente de `tauron.pos_venda` com `data_contato`, `canal_contato`, `resultado_contato`, `resposta`, `observacoes_contato`, `registrado_em` e `registrado_por`. Tentativas repetidas são rejeitadas. A automação semanal de pós-venda existente não foi modificada.

**Segurança:** funções só para `authenticated`, revogadas de `PUBLIC` e `anon`, com autorização de administrador ativo e ambiente de homologação dentro da própria RPC. Não foram criados contatos reais nem alterados registros comerciais. Testes na base: 2026-12-11 teve **0 elegíveis, 1 próximo e 0 contatados** entre clientes autorizados. Simulação de consulta em 2027-11-11 teve 1 elegível, demonstrando regra de 30 dias. Testes com alteração de data e registro fictício em transação reversível validaram o registro, o bloqueio de duplicidade e o bloqueio de clientes sem autorização; houve `ROLLBACK`. Registro fictício de 2 novos atendimentos (um com e-mail, outro sem) em `ROLLBACK` confirmou campo realmente opcional e certificado gerado em ambos, sem consumir registros reais.

**Publicação:** `index.html` padrão na V0.7.23 com `app.js?v=34` e `style.css?v=12`; usar entrada estável `https://gustavoaramalho.github.io/tauron-glass/?v=023` (parâmetro evita cache de HTML antigo). O GitHub Pages precisa concluir sua publicação antes de validar na interface real do celular.
