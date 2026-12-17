# Practice

Web app de estudo de piano: um plano de exercícios com temporizador, quatro ferramentas (Ear Training, Chord Dice, Progressions e Fake Book) e um histórico da prática. Funciona no browser, no computador e no telemóvel, sem instalar nada.

## Interface

- **Plan:** a lista de exercícios do dia, com resumo e barra de progresso. Em **Edit** escolhe-se a ferramenta de cada exercício, ajustam-se os minutos e juntam-se pausas (**+ Add break**). Um exercício com a ferramenta **Repertoire** pode apontar para uma peça (segunda linha no Edit): o botão do temporizador passa a dizer "Open <peça>" e abre a partitura, e tocar no selo do exercício na lista também a abre (no telemóvel é este o caminho). Sem peça escolhida, abre a aba Repertoire. O exercício "Repertoire" do plano passou a abrir a aba Repertoire (antes abria o Fake Book); para voltar ao Fake Book, escolhe-se no Edit. **Original plan** repõe os exercícios e os minutos de origem (pergunta antes). Os exercícios feitos ficam marcados até ao fim do dia; ao abrir a app, ela começa no primeiro exercício ainda por fazer.
- **Tools:** as quatro ferramentas, que se abrem a qualquer momento; a do exercício atual tem uma luz verde.
- **History:** dias e minutos por exercício (o temporizador livre conta também no histórico, como "Free timer"; clicando no nome dessa linha muda-se o nome lá mesmo, Enter guarda e Esc cancela), sequência de dias (aguenta até 2 dias seguidos de descanso), tempo total. Para guardar ou levar o histórico, usa-se o **Back up** (em baixo, no mesmo separador).
- **Metrónomo:** um botão ao lado do Restart plan; ao carregar abre um painel com ▶/■ e o andamento (− / + / barra); toca gravações reais de um bloco de madeira (VCSL, CC0), encurtadas para soarem a tique de metrónomo, a alternar entre tic e tac, com o primeiro tempo de cada 4 mais forte; tem o seu próprio motor de áudio; os tiques são marcados no relógio do motor de áudio, e se a página parar um instante nenhum sai fora de tempo.
- **Temporizador:** sempre visível numa barra no topo, com play/pausa e ✓ para dar o exercício por feito. Clicando no tempo, escreve-se lá mesmo um **temporizador livre** (Free timer) para uma coisa fora do plano: "15" são 15 minutos, "15:30" quinze minutos e meio; Enter (ou clicar fora) começa, Esc cancela; enquanto corre, o botão ✕ ao lado do ✓ cancela-o sem o contar no histórico; o exercício do plano fica onde estava, com o seu tempo, e o temporizador livre não marca nada como feito.

## Restart plan

No telemóvel e no computador, o **Restart plan** é só o ícone: o primeiro toque pergunta "Restart plan?", o segundo (em 4 s) recomeça.

## No telemóvel

- **Temporizador:** o "Open <ferramenta>" é um botão redondo com o ícone da ferramenta, na linha do tempo; nas Tools e no Plan a barra mostra só o tempo e os botões (no Plan o exercício já está destacado na lista; o nome aparece no History).
- **Botão ✓:** quando o tempo acaba, confirma e passa ao exercício seguinte (como o Next); num exercício já feito, salta para o próximo que falta. Só fica desligado com o plano todo feito.
- **Edit:** arrastar os exercícios pela pega ⠿ funciona também com o temporizador a correr, e o nome que se está a escrever já não se perde.
- **Abas:** ficam presas no topo junto ao temporizador, para se poder mudar de aba mesmo quando o Fake Book faz descer a página a seguir a grelha.
- **Barra do Fake Book:** quando o Play fica quase todo por baixo do temporizador, aparece a barra flutuante com um só botão (▶ / ■).
- **Barra do temporizador:** fica mais fina enquanto o temporizador está parado e volta ao tamanho normal quando corre.
- **Tools:** os nomes das ferramentas no seletor são maiores.
- **Fake Book:** o estilo, o tempo e o tom estão resumidos numa linha ("Jazz Swing · 140 bpm · C"), que abre os controlos completos; a grelha vem logo a seguir ao Play, e o mixer e a exportação ficam por baixo dela.

## Ferramentas

- **Ear Training:** uma nota de partida e um intervalo, com teclado de três oitavas (dó3 a dó6) e a resposta só quando se pede.
- **Chord Dice:** sorteia acordes; o botão **Reveal answer** só aparece quando há um acorde por revelar.
- **Progressions:** sorteia tonalidades para praticar progressões.

**Chord Dice — tempo da ronda:** a app conta o tempo desde o primeiro lançamento até ao 36.º acorde. Sem piano ligado, depois do último acorde toca-se no dado ("TAP WHEN DONE") para fechar a ronda. No fim aparece o tempo e se é o melhor. Rondas com menos de 20 s ou mais de 1 hora não contam. Os tempos ficam no separador **History** (cartão "Chord Dice rounds": última ronda, melhor, média das últimas 5 e gráfico, em que mais abaixo é mais rápido) e sincronizam entre aparelhos.

**Chord Dice com piano MIDI (Chrome):** com o piano ligado por USB, aparece a nota "Piano connected". Ao tocar o acorde (fundamental, 3.ª e 7.ª; a 5.ª é opcional; qualquer inversão, por exemplo baixo na mão esquerda e acorde na direita), a app passa sozinha ao seguinte, com um lançamento rápido. Uma nota errada no meio não deixa avançar. O último acorde fecha a ronda sozinho. Quando a ronda acaba, o tempo aparece em grande no lugar do acorde e, se o exercício atual do plano for o Chord Dice, fica marcado como feito (como carregar em ✓): o temporizador para e passa ao exercício seguinte. No gráfico, as rondas feitas com o piano têm o ponto cheio.

Cada ferramenta tem uma linha por baixo do título a dizer o que faz (no Ear Training muda com o modo, Sing it ou Name it). No Chord Dice, o título History só aparece depois do primeiro acorde.
- **Fake Book:** biblioteca de grelhas de acordes com uma banda de acompanhamento (piano, baixo e bateria).

## Abertura

Ao abrir, a app mostra o ícone inteiro, pequeno, sobre a cor de fundo da própria app; depois faz zoom para o centro da colcheia (pela haste) até o ecrã ficar com a cor da colcheia, que é a do fundo da app, e a app aparece (cerca de 1,5 s). No modo escuro, o ícone da animação tem as cores trocadas (quadrado claro, colcheia escura), para o fim ser escuro como a app. Com *Reduzir movimento* ligado no aparelho, é só um desvanecer curto. Está no início de `index.html` (`#pp-splash`).

O logótipo dentro da app, os ícones e a animação usam a mesma colcheia (a do Leland), com a mesma proporção dentro do quadrado.

## No telemóvel

O plano não mostra o tempo feito e o que falta, e o Edit fica ao lado do título. O temporizador mostra só o tempo e os botões em todas as abas. No Fake Book há um só botão, **Play** / **Stop**.

No Fake Book, uma partitura que cabe no ecrã não se mexe durante o play enquanto o compasso a tocar estiver à vista.

## Repertoire

Uma aba com as peças que tocas, em PDF (`pieces.js`, `pieces.css`). **Add PDFs** (ou arrastar PDFs para a aba) cria uma peça por ficheiro, com a capa feita a partir da primeira página. Em cada peça (botão •••): título, compositor, estado (**Learning**, **Polishing**, **Ready**), tom, andamento e notas, e trocar ou apagar o PDF. Pesquisa, filtro pelo estado e ordenação (Newest, Title, Composer).

Tocar na capa abre a partitura em ecrã inteiro: um toque à direita avança, à esquerda volta, ao centro mostra os controlos; também com as setas, o PageDown e os pedais Bluetooth de virar páginas. Num ecrã largo (iPad deitado, computador), duas páginas lado a lado; o botão de páginas, na barra de cima, muda para uma página de cada vez (e a app lembra-se). O ecrã não se apaga enquanto a partitura está aberta. **Zoom** até 400%: pinça com dois dedos (iPad, telemóvel), pinça no trackpad ou ⌘ + roda (Mac; no Safari também), botões − e + na barra (tocar na percentagem volta ao tamanho inteiro) ou teclas + − 0; com zoom, arrasta-se a página e mudam-se as páginas com as setas ‹ › da barra.

**Metrónomo na partitura:** com a partitura aberta, o botão do metrónomo passa para a barra de cima (ao lado do zoom), com o mesmo painel: play/stop, − / + e o tempo. A barra não se esconde enquanto o painel está aberto. Ao fechar a partitura, o metrónomo volta para o lado do Restart plan e continua a tocar se estava a tocar.

**Ir para uma página:** tocar no número da página, na barra de cima (ou carregar em G no teclado), e escrever o número; Enter (ou Go) vai, Esc cancela. Um número maior do que o total vai para a última página.

**Peças grandes:** a página aparece primeiro numa versão leve e logo a seguir nítida; desenha-se uma página de cada vez, a do ecrã primeiro, e depois a seguinte e a anterior ficam prontas. Ao mudar de página depressa, o que já não interessa deixa de ser desenhado, e as páginas longe da atual saem da memória (importante no iPad e no iPhone).

**Tempo de prática por peça:** enquanto o temporizador corre num exercício Repertoire, o tempo conta para a peça aberta na partitura, ou, se nenhuma estiver aberta, para a peça escolhida no exercício. Cada capa mostra "Practised <quando> · <tempo total>" (a partir de 1 minuto). Com a sincronização, o tempo de cada aparelho soma-se.

Com a sincronização ligada, a lista das peças vai no ficheiro de sempre e cada PDF num ficheiro secreto próprio na tua conta do GitHub, para aparecer nos outros aparelhos. O GitHub só deixa ler estes ficheiros até 10 MB, por isso um PDF acima de cerca de 7 MB fica só no aparelho onde foi posto. Apagar uma peça apaga-a também nos outros aparelhos e no GitHub. Os PDFs ficam guardados no aparelho (IndexedDB) e abrem sem internet.

## Janela no computador

Instalada no computador (Chrome: ícone de instalar na barra de endereço; Safari: Ficheiro → Adicionar à Dock), a app abre, da primeira vez, com a janela do tamanho do ecrã disponível; depois fica com o tamanho que lhe deres.

## Ear Training — Name it

No Ear Training há dois modos: **Sing it** (o treino de cantar ou tocar o intervalo) e **Name it**, para quando não há um piano à frente: a app toca um intervalo a partir de uma nota ao acaso e escolhe-se o nome (m2 a P8). Acertos a verde; num erro, a escolha fica a vermelho, a certa a verde, e o intervalo toca outra vez. Depois de responder, o botão grande passa a **Next**, e **Hear it again** volta a tocar o intervalo. Em **Settings**: **Up**, **Down**, **Together** (as duas notas juntas) ou **Mix** (ao acaso), e os intervalos do jogo (ou *Thirds, 4th, 5th, octave*; **All** escolhe todos e passa a **None**, que os tira todos, para escolher só alguns; são precisos pelo menos dois). Barra de espaços: tocar (outra vez); Enter: o seguinte. A cada 10 respostas, a percentagem fica no History (*Ear Training — name it*). Ficheiro: `ear-identify.js`.

## Transcribe (fora da app por agora)

O Transcribe fica de fora por agora: não aparece nas ferramentas e a página não carrega `transcribe.js`. Os ficheiros continuam na pasta (`transcribe.js`, `vendor/abcjs-basic-min.js`, `vendor/fonts/`) e as transcrições guardadas ficam no browser, para o voltar a ligar mais tarde (em `index.html` há uma nota com o que repor; em `interface.js`, voltar a pôr a linha do Transcribe na lista `TOOLS`). O que está abaixo descreve a ferramenta como ficou.

No telemóvel o Transcribe não aparece (escrever uma partitura pede um ecrã maior); as transcrições continuam a sincronizar e abrem no computador.

Uma ferramenta para transcrever de ouvido: ouvir uma gravação, repetir e abrandar um trecho, e escrever as notas na pauta.

- **Leitor:** escolhe-se (ou larga-se) a gravação; aparece o desenho do som. Arrastar sobre ele marca um trecho para repetir (**Loop**); tocar nele salta para esse ponto. **Speed** abranda sem mudar a afinação (25–100%). A barra de espaços toca e pára.
- **New sheet:** título, compasso, tom e andamento; aparece uma pauta dupla vazia (clave de sol e de fá).
- **Escrever notas:** escolhe-se a figura (semibreve a semicolcheia; **·** pontuada; teclas 1–5 e .), e clica-se na pauta na altura da nota, ou toca-se no teclado MIDI ou no teclado do ecrã (**Keyboard**); as notas tocadas juntas entram como acorde. A nota entra no cursor (“Next: bar 2, beat 3”), que avança; **Rest** (tecla 0) escreve uma pausa da figura escolhida no cursor (substitui o que lá estava; o resto do compasso continua com as pausas que faltam; clicar numa pausa e Delete apaga-a); **Chord** (tecla C) junta notas ao acorde anterior; ◀ ▶ movem o cursor; tocar numa nota põe o cursor a seguir a ela.
- **Teclado, como no MuseScore:** **A–G** escrevem a nota no cursor azul (na oitava mais próxima da nota anterior, com a armação do tom); **Shift + letra** junta-a ao acorde; **3** semicolcheia, **4** colcheia, **5** semínima, **6** mínima, **7** semibreve, **.** pontuada, **0** pausa; **♯ ♭ ♮** na barra mudam só o acidente da nota selecionada (ou da acabada de escrever), que fica no mesmo lugar da pauta (dó♯, dó♭, dó♮); **·** pontua a próxima nota, ou acrescenta/tira o ponto de uma nota que se selecionou; **⌘↑/⌘↓** uma oitava; **⌘Z / ⌘⇧Z** desfazer e refazer; a barra de espaços toca e pára a gravação. Por baixo da partitura, uma linha diz o que está selecionado ou onde está o cursor.
- **Escolher onde escrever:** clicar numa pausa (num compasso vazio, a pausa de compasso inteiro) põe o cursor no início dela e seleciona-a; o que se escrever a seguir entra ali. Clicar na pauta por cima ou por baixo de uma pausa escreve logo a nota nesse sítio do compasso; por cima ou por baixo de uma nota, junta a nota nova a esse acorde.
- **Durações e ligaduras:** com uma pausa ou uma nota selecionada, escolher uma figura (botão ou teclas 3–7) muda a sua duração; uma pausa mais longa ocupa as notas seguintes do compasso. **Ligaduras:** o botão de ligadura ou a tecla **+** liga a nota selecionada (ou a acabada de escrever) à seguinte da mesma altura (se não houver, cria-a no cursor; outra vez, desliga); uma nota mais longa do que o resto do compasso continua no compasso seguinte, ligada. As notas ligadas tocam como uma só (Play e MIDI) e vão ligadas para o MusicXML. As pausas que a app põe nos espaços vazios seguem os tempos do compasso.
- **Ligaduras de expressão:** com uma nota selecionada, **S** (ou o botão) liga-a à nota seguinte da mesma pauta; S na última nota da ligadura estica-a; S na primeira tira-a.
- **Compassos:** em **Tempo · Time → Bar**: **Insert** (um compasso vazio antes do compasso da seleção ou do cursor), **Delete**, **Copy** e **Paste** (por cima); também **⌘C / ⌘V**.
- **Cada nota fica na pauta onde foi escrita** (clicando numa pauta, ou na da nota anterior quando se escreve pelas letras): ao subir ou descer, usa linhas suplementares em vez de saltar para a outra clave. As notas tocadas no teclado MIDI vão para a pauta da sua altura (do dó central para cima, clave de sol).
- **Corrigir:** tocar numa nota seleciona só essa (outra vez: o acorde inteiro); arrasta-se para cima ou para baixo, cada nota de um acorde à sua parte; ▲/▼ meio-tom, Delete, **+ Note**, Undo. As colcheias e semicolcheias de cada tempo aparecem ligadas por barras.
- **Import MIDI:** para começar de uma transcrição feita noutro sítio (por exemplo no MuScriptor, gratuito em muscriptor.kyutai.org, ou no Songscription): escolhe-se o `.mid`, e com várias faixas escolhe-se a do piano.
- **Mantém-se:** ▶ Play (com as notas a acender), Practice (Melody, Bass, Chords, Rhythm; o Listen usa o leitor, com o loop e a velocidade), My transcriptions (guardadas sozinhas, com a gravação), Export (PDF, MIDI, MusicXML, grelha de acordes no Fake Book) e o progresso no History.
- Os símbolos das figuras, da pausa e dos acidentes vêm do Leland, o tipo de letra de música do MuseScore (SIL OFL 1.1). Em **Tempo · Time → Key** muda-se o tom da pauta (a armação de clave); as notas mantêm o som.
- A transcrição automática por IA foi retirada, e os seus ficheiros também (`vendor/onnx/`, `vendor/basic-pitch*`). Se ainda estiverem no repositório, podem apagar-se: já não são usados.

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

No telemóvel a app não faz zoom (nem com dois dedos, nem com toque duplo, nem ao tocar num campo de texto). O ícone da app é o mesmo do cabeçalho: a colcheia ♪, sobre o quadrado cor de tinta. Quem já tinha a app no ecrã principal deve removê-la e voltar a adicioná-la para ver o ícone novo (o iPhone guarda o ícone de quando a app foi adicionada).


No Safari do iPhone ou do iPad: **Partilhar → Adicionar ao ecrã principal**. A app abre sem a barra do Safari e funciona sem rede (os sons e as bibliotecas ficam guardados quando são usados pela primeira vez; o modelo de piano do Transcribe também). Quando o site é atualizado, a versão nova chega sozinha na vez seguinte em que a app abre com rede. Ficheiros: `manifest.webmanifest`, `sw.js` e a pasta `icons/`.


## Guardar os dados

Em **History → Back up**: **Back up everything** descarrega um ficheiro com todos os dados da app neste aparelho (plano, histórico, músicas, transcrições sem as gravações, os dados do repertório sem os PDFs; nunca a chave do GitHub), e **Restore from a backup…** repõe-no aqui ou noutro aparelho. O Restore também aceita os ficheiros antigos do "Export history": junta esse histórico ao que já existe. No Safari, uma app que não está no ecrã principal pode perder os dados se não for aberta durante 7 dias: aparece um aviso quando não há sincronização ligada.

Quem abre a app pela primeira vez vê uma página curta de boas-vindas, uma só vez.
