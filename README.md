# Practice

Web app de estudo de piano: um plano de exercícios com temporizador, quatro ferramentas (Ear Training, Chord Dice, Progressions e Fake Book) e um histórico da prática. Funciona no browser, no computador e no telemóvel, sem instalar nada.

## Interface

- **Plan:** a lista de exercícios do dia, com resumo e barra de progresso. Em **Edit** escolhe-se a ferramenta de cada exercício, ajustam-se os minutos e juntam-se pausas (**+ Add break**). Os exercícios feitos ficam marcados até ao fim do dia; ao abrir a app, ela começa no primeiro exercício ainda por fazer.
- **Tools:** as quatro ferramentas, que se abrem a qualquer momento; a do exercício atual tem uma luz verde.
- **History:** dias e minutos por exercício (o temporizador livre conta também no histórico, como "Free timer"; clicando no nome dessa linha muda-se o nome lá mesmo, Enter guarda e Esc cancela), sequência de dias (aguenta até 2 dias seguidos de descanso), tempo total, e exportação/importação do histórico.
- **Metrónomo:** um botão ao lado do Restart plan; ao carregar abre um painel com ▶/■ e o andamento (− / + / barra); toca gravações reais de um bloco de madeira (VCSL, CC0), encurtadas para soarem a tique de metrónomo, a alternar entre tic e tac, com o primeiro tempo de cada 4 mais forte; tem o seu próprio motor de áudio; os tiques são marcados no relógio do motor de áudio, e se a página parar um instante nenhum sai fora de tempo.
- **Temporizador:** sempre visível numa barra no topo, com play/pausa e ✓ para dar o exercício por feito. Clicando no tempo, escreve-se lá mesmo um **temporizador livre** (Free timer) para uma coisa fora do plano: "15" são 15 minutos, "15:30" quinze minutos e meio; Enter (ou clicar fora) começa, Esc cancela; enquanto corre, o botão ✕ ao lado do ✓ cancela-o sem o contar no histórico; o exercício do plano fica onde estava, com o seu tempo, e o temporizador livre não marca nada como feito.

## No telemóvel

- **Temporizador:** o "Open <ferramenta>" é um botão redondo com o ícone da ferramenta, na linha do tempo; nas Tools e no Plan a barra mostra só o tempo e os botões (no Plan o exercício já está destacado na lista; o nome aparece no History).
- **Fake Book:** o estilo, o tempo e o tom estão resumidos numa linha ("Jazz Swing · 140 bpm · C"), que abre os controlos completos; a grelha vem logo a seguir ao Play, e o mixer e a exportação ficam por baixo dela.

## Ferramentas

- **Ear Training:** uma nota de partida e um intervalo, com teclado de três oitavas (dó3 a dó6) e a resposta só quando se pede.
- **Chord Dice:** sorteia acordes; o botão **Reveal answer** só aparece quando há um acorde por revelar.
- **Progressions (Key Generator):** sorteia tonalidades para praticar progressões.
- **Fake Book:** biblioteca de grelhas de acordes com uma banda de acompanhamento (piano, baixo e bateria).

## Transcribe

Uma gravação de piano passa a partitura (clave de sol e clave de fá). Escolhe-se (ou larga-se) um ficheiro de áudio (MP3, WAV, M4A…) e a transcrição começa sozinha; por cima da partitura ficam **▶ Play**, **Practice** e **Tempo · Time** (para corrigir, se for preciso):

- **Dois modelos**, à escolha por baixo da área do ficheiro (a escolha fica guardada):
  - **Piano · accurate** (predefinido): o modelo de transcrição de piano de **Kong et al. (ByteDance)**, "High-resolution Piano Transcription with Pedals by Regressing Onset and Offset Times" (2021), pesos CC BY 4.0, em conversões ONNX do modelo de notas (primeiro a do musicnote.app, feita para o browser — Hugging Face: baroned/musicnote-ondevice-models; depois a do Pianino — Clement11800/pianino-model), corrido no browser com o **ONNX Runtime Web** (MIT, em `vendor/onnx/`). Prevê onde cada nota começa e acaba; o áudio vai a 16 kHz em segmentos de 10 s sobrepostos a meio, e as notas são lidas com o método original dos autores. O modelo (cerca de 99 MB) é descarregado na primeira transcrição e fica guardado no browser. Se não estiver disponível, a app avisa e usa o rápido.
  - **Fast:** o Basic Pitch (abaixo), leve e rápido.
- O modelo **Basic Pitch** do Spotify (Apache 2.0, corre no próprio browser com TensorFlow.js) analisa o espectro do som e encontra as notas, várias ao mesmo tempo; as notas que são só harmónicos de outra mais forte (uma oitava, uma 12.ª ou duas oitavas acima, ao mesmo tempo) são retiradas. Uma nota que reaparece pouco depois de ter sido tocada, sem um ataque novo claro, é tratada como a mesma nota a continuar a soar (não como uma nota nova).
- A app sugere o andamento a partir dos inícios das notas e escolhe sozinha a nota mais curta (colcheia ou semicolcheia: a mais simples que encaixa no que foi tocado) e quantas notas guardar (a afinação que no teste encontrou todas as notas com menos notas a mais). Só o andamento e o compasso se podem corrigir, em **Tempo · Time**.
- Cada nota continua enquanto o modelo ainda a ouve com alguma força, para as notas longas durarem o que realmente duram; numa pauta, as notas seguradas enquanto a mesma mão toca outras ficam numa segunda voz (hastes para baixo), com a duração inteira.
- A armação de clave é adivinhada pelas notas que mais soam; do dó central para cima é a clave de sol, abaixo a de fá. A primeira nota é tomada como o primeiro tempo.
- **My transcriptions:** cada transcrição fica guardada sozinha neste browser (as notas e as correções; a gravação também, para o Listen do Practice), e volta a abrir-se na lista no topo da ferramenta; ✕ apaga (pede confirmação). Com a sincronização ligada, as transcrições passam para o outro aparelho, sem a gravação (o Listen só funciona onde ela está). Numa transcrição guardada, mudar o tempo ou o compasso pede para escolher a gravação outra vez.
- **Export → MusicXML (MuseScore…)** descarrega a partitura (duas pautas, as duas vozes, armação, compasso e andamento) para continuar a editar no MuseScore, no Sibelius ou no Finale. **Chord chart → Fake Book** reconhece os acordes de cada meio compasso (maior, menor, 7, maj7, m7, m7b5, diminuto, aumentado, sus4, 6, m6) e cria a grelha no Fake Book, para tocar por cima com a banda.
- **Practice** tem quatro treinos: **Melody** (tocar a melodia), **Bass** (a linha do baixo), **Chords** (ouvir cada acorde e dizer o tipo) e **Rhythm** (depois de uma contagem, marcar o ritmo com o botão Tap, a barra de espaços ou qualquer tecla MIDI). Cada um fica no History com o seu nome.
- **Onde começa o piano:** a app deteta quando o piano entra (o som fica estável de nota para nota; a fala e o ruído não) e deixa de fora o que vem antes; em **Tempo · Time → Start at** vê-se e muda-se o início.
- **Import MIDI:** em vez de um áudio, escolhe-se um ficheiro `.mid` (por exemplo do MuScriptor, gratuito em muscriptor.kyutai.org, ou do Songscription); com várias faixas, escolhe-se a do piano. A primeira nota é o início. **Add the recording too** junta o áudio para o Listen.
- **Tom e acordes:** entre um tom maior e o seu relativo menor, o baixo decide (o primeiro acorde conta a dobrar); os acordes incluem também m9, maj9, 9, 7sus4 e 11.
- **Show score:** a partitura não aparece logo (para se poder praticar primeiro); este botão mostra-a e esconde-a.
- **Corrigir a partitura:** toca-se numa nota ou num acorde e aparece uma barra com as notas desse acorde (cada uma com ▲/▼ meio-tom e ✕ para apagar), **◀ Shorter** / **Longer ▶**, **Delete** e **Undo**. Também se pode arrastar uma nota para cima ou para baixo: sobe ou desce pela escala da tonalidade, uma posição da pauta de cada vez (com o rato, diretamente; com o dedo, toca-se primeiro na nota para a selecionar e depois arrasta-se). A barra de edição fica no fundo do ecrã, para a partitura não se mexer. No teclado, com uma nota ou um acorde selecionado: **Delete**/**⌫** apaga, **↑**/**↓** sobe ou desce meio-tom, **Esc** tira a seleção. O Play e o Practice usam a versão corrigida; mudar o tempo ou o compasso volta a escrever a partitura a partir do áudio.
- **Export:** **PDF (print)** abre a janela de impressão só com a partitura, numa folha A4 (no Mac: *Guardar como PDF*); **MIDI file** descarrega as notas (andamento, compasso, mão direita e mão esquerda em faixas separadas), para abrir no GarageBand, no Logic ou no MuseScore. Os dois levam as correções feitas.
- **▶ Play** toca a transcrição como está escrita (já acertada ao tempo e ao compasso), com o piano da app, para a comparares com o original; as notas que estão a soar acendem na partitura e a página acompanha.
- **Practice** (aparece só quando se carrega nele): escolhem-se uns compassos e ouve-se o original em loop, a 100%, 75% ou 50% da velocidade sem mudar a afinação; em **Play the melody yourself** a partitura desses compassos começa vazia e cada nota da melodia descoberta aparece no seu lugar (a verde; as mostradas pelo Answer a amarelo); no fim aparecem os compassos completos. Toca-se a melodia (a nota mais aguda de cada ataque) no teclado MIDI ou no teclado do ecrã: as certas ficam a verde, as erradas piscam a vermelho (com "oitava errada", "mais acima" ou "mais abaixo"); **Hint** toca a nota seguinte; **Answer** mostra a resposta nota a nota (o nome, a tecla acesa a amarelo e o som; o ponto fica amarelo e conta como não encontrada); no fim aparecem os compassos completos e a percentagem de acerto.
- A partitura é desenhada pelo **abcjs** (MIT). Funciona melhor com piano sozinho e uma gravação limpa; o resultado deve ser sempre revisto.
- As bibliotecas (cerca de 3,4 MB, em `vendor/`) só são descarregadas na primeira transcrição. Só funciona no site publicado, não nas previews do claude.ai.

## Fake Book

- **Importar (Import):** cola-se um link de uma música ou de uma playlist, ou um endereço web (`https://…`) de uma página ou ficheiro com músicas; escolhe-se um ficheiro `.html` exportado; ou um **PDF** de uma partitura (lead sheet) com **Choose PDF…**.
- **Importar de PDF:** a app encontra as pautas e as barras de compasso, lê as cifras por cima (pelo texto do PDF quando o tem, por OCR quando é uma digitalização) e traduz a escrita das cifras manuscritas (AMI7 → Am7, CMA7 → Cmaj7, BMI7(b5) → Bm7b5). Antes de importar mostra os compassos para rever: os que teve de adivinhar ficam a amarelo, os vazios a tracejado (um compasso vazio continua o acorde anterior). Secções, repetições e coda acrescentam-se depois no editor de compassos.
- **A forma da música:** ao tocar a grelha inteira, a banda segue as repetições (incluindo "3x"), as casas 1 e 2, D.C. e D.S., "al Fine" e "al Coda". Um loop marcado com o rato toca em linha.
- **Símbolos:** compassos sem acorde (N.C.: o piano e o baixo param, a bateria continua), barras de pausa ("C7 / / G7" = três tempos de C7 e um de G7), acordes alternativos entre parênteses (mostrados, não tocados) e mudanças de compasso a meio da música. A grelha mostra os sinais de repetição, segno, coda, casas, saltos e mudanças de compasso; o editor de compassos tem uma secção **Form** para os definir à mão.
- **Editores e transposição:** o editor de compassos mostra os acordes como a grelha os mostra (transpostos) e guarda-os no tom da música; o editor da música abre uma música transposta no tom que se vê, e ao guardar esse passa a ser o tom.
- **Barra do Fake Book:** quando o Play e o Stop de cima da grelha saem de vista, aparece por baixo do temporizador uma barra com a música, o compasso, o tempo, ▶/❚❚ e ■. A grelha desliza sozinha para o compasso que está a tocar.
- **Apagar músicas:** botão vermelho, com confirmação.
- **Esconder a lista de músicas:** no computador, o botão ‹ no cabeçalho da lista ("My songs") esconde a lista e o mixer, e a grelha alarga; fica uma barra estreita à esquerda, só com uma seta (›), que os traz de volta. Fica guardado.

## A banda

- **19 estilos:** Jazz Swing, Swing Two-Feel, Jazz Waltz, Ballad, Bossa Nova, Samba, Partido Alto, Latin Jazz, Afro 12/8, Boogaloo, Second Line, Blues Shuffle, Slow Blues, Jazz Even 8ths, Even 16ths, Pop, Rock, Funk e Reggae.
- **Piano:** voicings de duas mãos, figuras variadas por estilo, pedal nas baladas, ruído do abafador ao largar as teclas; a andamentos lentos repete os acordes longos com variação (voz de cima, arpejo, notas do meio) e a andamentos rápidos (acima de ~190 bpm) acompanha com menos acordes.
- **Baixo:** walking bass nas escalas de cada acorde; nas notas longas a andamentos lentos passa à quinta ou à oitava.
- **Bateria:** nos estilos de jazz e latinos, uma bateria de jazz (Virtuosity Drums) com várias gravações de cada prato, pratos ligeiramente suavizados e bombo, tarola e timbalões com menos ressonância e sala; nos estilos pop, rock, funk, reggae e even 16ths, a Big Rusty; escovas na ballad e no samba. Percussão latina (congas, bongós, cowbell, claves, guiro, shaker, agogô) no Latin Jazz, Boogaloo, Bossa, Samba, Partido Alto e Afro 12/8.
- **Som:** reverb de sala, instrumentos colocados no estéreo, pequenas variações de afinação e volume em cada nota e pancada, compressão suave de toda a banda, e volumes acertados entre estilos (dentro de 1 LU).
- **Mixer:** volume de cada instrumento e da banda inteira.

## Sincronizar o computador e o telemóvel

No separador **History**, o cartão **Sync across devices** liga a app à tua conta do GitHub: cria-se uma chave (token) só com a permissão **Gists** (o link no cartão abre a página certa do GitHub), cola-se no cartão e faz-se o mesmo no outro aparelho. A app guarda os dados num Gist secreto da tua conta ("Practice app sync") e sincroniza ao abrir, a cada 2 minutos, ao sair da página e com **Sync now**.

- **Histórico:** cada aparelho guarda o seu registo; o histórico mostra a soma de todos, por isso nada é contado a dobrar.
- **Músicas:** juntam-se as de todos os aparelhos (reconhecidas pelo título, artista e acordes, para não haver repetidas); uma música apagada num aparelho é apagada em todos.
- **Plano:** fica a alteração mais recente.
- A chave fica guardada só no browser de cada aparelho; **Disconnect** apaga-a desse aparelho.

## Teclado MIDI

Num browser com MIDI na página (Chrome, Edge ou Firefox; no Safari do Mac, com a extensão "Web MIDI for Safari"), basta ligar o teclado: a app deteta-o, mostra um aviso curto e toca o piano com a força de cada tecla e o pedal de sustain, nas 88 teclas (lá0 a dó8). O teclado tem um motor de áudio próprio, por isso pôr o Fake Book em pausa não o atrasa nem acorda a banda. Ao ligar o teclado, o piano da banda passa a 0 (pode voltar a subir-se no mixer); ao desligar, volta ao que estava. No iPhone e no iPad os browsers não têm MIDI. O som começa depois do primeiro clique ou tecla na página (regra dos browsers).

## Ficheiros

- `index.html` — a página e o plano, temporizador, Ear Training, Chord Dice e Progressions.
- `fake-book.js`, `fake-book.css` — o Fake Book, a banda e o leitor.
- `import-songs.js` — o importador de músicas (links, playlists, ficheiros exportados).
- `transcribe.js` — a ferramenta Transcribe; usa `vendor/onnx/` (ONNX Runtime Web, MIT) para o modelo de piano, e `vendor/basic-pitch.bundle.js` (Basic Pitch e TensorFlow.js, Apache 2.0), `vendor/basic-pitch-model/` e `vendor/abcjs-basic-min.js` (MIT).
- `pdf-import.js` — a importação de PDFs; usa as bibliotecas em `vendor/` (PDF.js da Mozilla e Tesseract.js, ambos Apache 2.0, cerca de 12 MB, descarregadas só quando se escolhe um PDF).
- `interface.js`, `interface.css`, `theme.css` — a interface (Plan / Tools / History) e o tema. Sem estes três ficheiros, a app abre com o aspeto antigo.
- `samples/` — os sons, o `manifest.json` que os descreve, e os créditos e licenças.

## Créditos dos sons

Ver `samples/CREDITS.txt` e os ficheiros `LICENSE-*` em `samples/`:

- Piano acústico: Salamander Grand Piano (CC BY 3.0, crédito obrigatório).
- Rhodes: jRhodes3d (CC BY-NC: só para uso não comercial; se a app for monetizada, retirar `samples/ep.mp3`).
- Baixos elétricos (Black and Blue), bateria Big Rusty Drums, contrabaixo Meatbass: Karoryfer Samples (CC0).
- Bateria de jazz: Virtuosity Drums, Versilian Studios e Karoryfer Samples (CC0).
- Vibrafone, percussão latina e o bloco de madeira do metrónomo: Versilian Community Sample Library (CC0).
- Órgão e outros sons de recurso: FluidR3 (MIT).

## Publicar no GitHub

1. Carregar o conteúdo desta pasta para a raiz do repositório (o `index.html` tem de ficar na raiz, não dentro de uma subpasta).
2. Em **Settings → Pages**, escolher o ramo `main` e a pasta `/ (root)`.
3. Esperar pelo visto verde em **Actions** e abrir o link indicado em Settings → Pages; recarregar com Cmd+Shift+R (ou Ctrl+Shift+R).


No Safari sem uma extensão de MIDI, a app mostra um aviso discreto no Fake Book e no Practice do Transcribe: para usar um teclado MIDI, instalar uma extensão (por exemplo, “Web MIDI for Safari”) ou abrir a app no Chrome.


## Instalar no iPhone e usar sem internet

No Safari do iPhone ou do iPad: **Partilhar → Adicionar ao ecrã principal**. A app abre sem a barra do Safari e funciona sem rede (os sons e as bibliotecas ficam guardados quando são usados pela primeira vez; o modelo de piano do Transcribe também). Quando o site é atualizado, a versão nova chega sozinha na vez seguinte em que a app abre com rede. Ficheiros: `manifest.webmanifest`, `sw.js` e a pasta `icons/`.
