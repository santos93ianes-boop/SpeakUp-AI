# SpeakUp AI 3.1 — Palavras mais usadas (revisão GitHub)

Aplicativo Android em Java + WebView. Base: SpeakUp AI 3.0.0. O mesmo identificador `com.speakup.ai` foi mantido (versionCode 6, versionName 3.1.0).

## O que mudou
- Área de estudo compartilhada por inglês (en-US), espanhol (es-ES) e alemão (de-DE), com **620 termos e expressões por idioma (1.860 entradas nos três idiomas)** em **30 temas**. A biblioteca inclui conteúdo básico e expressões profissionais; algumas palavras essenciais também aparecem nas telas anteriores.
- Novo atalho **Palavras mais usadas**: 262 entradas adicionais em oito temas (pronomes, artigos, perguntas, conectivos, preposições, frequência, verbos, adjetivos, substantivos e frases comuns). A seleção é pedagógica, voltada ao uso cotidiano; não representa um ranking estatístico de frequência.
- 70 exemplos contextualizados com tradução e áudio da frase; os cartões revelam o exemplo junto da tradução.
- A prática diária prioriza itens pendentes e intercala os novos temas essenciais. Os identificadores das 358 entradas anteriores e a chave de progresso local permanecem iguais.
- Busca no idioma selecionado ou em português; filtros mais usadas, básico, cotidiano e profissional. Indicações A1/A2/B1 são classificações internas aproximadas, não certificação oficial.
- Áudio em velocidade normal e reduzida; botão de repetição via reconhecimento de voz. A comparação é textual, não uma avaliação fonética.
- Cartões com tradução oculta; revisão de itens difíceis e intervalos de 1, 2, 4, 7, 14 e 30 dias após acertos/lembranças; erros ficam disponíveis para nova revisão.
- Quiz de tradução, treino de escuta, favoritos, prática diária de até 10 itens e progresso por assunto.
- Progresso salvo localmente por idioma, independente das estatísticas antigas. Aulas e conversações existentes preservadas e acessíveis pelo botão Aulas. As conversações anteriores são locais/guiadas, não IA generativa.
- Temas de manutenção industrial, compressores centrífugos e de parafuso, ferramentas, segurança, medições, diagnóstico e frases de serviço técnico.

## Como usar
1. Escolha o idioma na tela inicial.
2. Toque em Começar prática diária, ou toque em Palavras mais usadas e escolha um dos oito temas.
3. Ouça, repita, tente lembrar e revele a tradução. Marque se lembrou ou não.
4. Use Quiz e Escuta dentro dos temas. Revisão reúne itens vencidos e favoritos; Progresso registra acertos/lembranças e dias de prática.
5. Use Aulas para entrar na versão anterior de cada idioma.

O conteúdo funciona sem backend. A voz depende do mecanismo de texto para fala do Android e dos dados instalados; reconhecimento de voz pode depender do serviço e da internet. No navegador, voz depende do suporte do navegador. O novo progresso é armazenado no dispositivo; não há sincronização entre aparelhos.

## Gerar APK no GitHub — versão revisada

1. Extraia o ZIP e envie os arquivos e pastas extraídos para a **raiz** do repositório, nunca apenas o ZIP ou uma pasta externa que contenha o projeto.
2. Na aba **Code**, confirme que `app/`, `build.gradle`, `settings.gradle`, `tests/` e `.github/workflows/build-apk.yml` aparecem na raiz. Se a pasta oculta .github não for enviada, siga `COMO_CORRIGIR_ACTIONS.txt` para criar o workflow manualmente.
3. Após o commit, abra **Actions → Build Android APK**. O workflow é disparado por push em qualquer branch. Também pode ser iniciado manualmente pela aba Actions, desde que esteja na branch padrão.
4. **Queued / In progress (amarelo)**: aguarde; não é um erro. O tempo em fila depende do GitHub.
5. **Success (verde)**: abra a execução e baixe `SpeakUpAI-debug-apk` em Artifacts. Extraia `app-debug.apk`.
6. **Failure (vermelho)**: abra o job e copie o erro da primeira etapa que falhou.

O workflow instala/verifica Java 17, Gradle 8.9, Android SDK 35 e Build Tools 35.0.0, executa os três testes Node.js, compila o APK e confere se o APK existe, está íntegro e assinado. Não é necessário Android Studio no seu computador para esse processo. O aplicativo e os 620 termos por idioma foram preservados.

Para instalar sobre versão anterior, é necessária assinatura compatível. Caso o Android indique conflito de assinatura, preserve os dados antes de tomar qualquer decisão de desinstalação.

## Validação
`node tests/study-test.js` verifica dados, busca, opções, estado, intervalos e isolamento de progresso; `node tests/german-smoke-test.js` verifica o módulo de alemão anterior. `node tests/study-dom-test.js` testa os controles da interface, navegação, áudio simulado e persistência em DOM simulado. O teste opcional `node tests/study-ui-test.js` requer Playwright e um navegador Chromium instalado (defina CHROMIUM_PATH se necessário). A interface pode ser aberta em um navegador a partir de `app/src/main/assets/index.html`. A compilação Android exige SDK 35/Gradle 8.9; valide áudio e microfone em um celular com os idiomas instalados.
