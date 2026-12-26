# SpeakUp AI 2.3.0 — Inglês, Espanhol e Alemão

Projeto Android com WebView, Java e conteúdo local. Esta versão usa como base o
pacote SpeakUp AI v2.2 (Viagem, Hotel, Comidas e Cortesia). As telas e o conteúdo
de inglês e espanhol foram preservados.

## Novidades: Deutsch (alemão)
- Seleção de três idiomas na tela inicial.
- 114 itens de vocabulário em 11 temas, com frases de exemplo e tradução em português.
- Aulas rápidas de gramática: artigos, sein/haben, posição do verbo, perguntas, pedidos e negação.
- Quiz por tema ou geral, com oito perguntas e feedback.
- Prática guiada de frases com Luna, entrada por texto ou reconhecimento de voz.
- Voz alemã pelo mecanismo de texto para fala do Android (de-DE).
- Progresso local independente, com XP e itens praticados.
- Vocabulário de treinamento e manutenção industrial: compressor centrífugo, compressor de parafuso, impelidor, mancal, folgas, vibração, torque, pinhão e outros.

O alemão inclui conteúdo introdutório e vocabulário prático; não é um curso
completo certificado A1–C2. A conversação continua sendo guiada localmente, sem
serviço de IA generativa. A correção compara com o exemplo da lição e não
avalia todas as traduções alternativas possíveis.

## Gerar o APK no GitHub
1. Extraia este ZIP e envie o conteúdo da pasta para a raiz do repositório do app.
   Inclua a pasta oculta .github; não envie apenas o arquivo ZIP.
2. Abra a aba **Actions** no GitHub.
3. Escolha **Build Android APK**.
4. Clique em **Run workflow** em main ou master, ou faça um push para uma dessas branches.
5. Quando a execução concluir com sucesso, abra-a e baixe o artefato
   `SpeakUpAI-debug-apk`. Extraia o arquivo `app-debug.apk`.

O applicationId (com.speakup.ai) permanece o mesmo, com versionCode 4 e versionName 2.3.0.
Para instalar por cima de uma versão anterior, a assinatura do APK deve ser
compatível. Se a instalação falhar por assinatura diferente, não desinstale
o app antes de preservar quaisquer dados locais importantes.

## Voz alemã
Verifique se o Android possui um mecanismo de texto para fala com dados de voz
Deutsch (Deutschland) e permita o microfone. O reconhecimento é feito pelo
serviço de voz disponível no dispositivo; pode depender de conexão à internet.
O app não envia seu próprio áudio para um backend de IA.

## Testes
Execute `node tests/german-smoke-test.js` para verificar a lógica do módulo
alemão em ambiente Node.js com DOM e ponte Android simulados. A validação
inclui conteúdo, temas, gramática, chamadas de voz, exercícios, respostas e
persistência simulada de XP. O APK precisa ser compilado pelo workflow ou
Android Studio (SDK 35) e o áudio/microfone validados em um dispositivo real.
