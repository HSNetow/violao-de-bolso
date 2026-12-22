# Violão de Bolso

App pessoal para aprender violão no celular. O microfone ouve o que você toca e o app espera por você.
Funciona no navegador; não precisa de loja de aplicativos.

## Por onde começar

1. Abra o app e toque no cartão grande do topo da tela **Aulas**. Ele sempre mostra a próxima coisa a fazer.
2. Na primeira vez, o app afina o violão com você, corda por corda. Ele confere de novo a cada 3 horas.
3. Faça uma aula por dia. Cada uma tem de 5 a 10 minutos e termina numa música.

Se o app não reconhecer algo que você tocou certo, use **Toquei certo**. A aula continua e o som fica
guardado no aparelho (em Ferramentas), para a escuta poder ser corrigida depois. **Pular** também está sempre lá.

## Como abrir

### No computador

Dê dois cliques em `iniciar.bat`. O navegador abre em `http://localhost:8080`. Permita o microfone.
Precisa do [Node.js](https://nodejs.org), já instalado nesta máquina.

### No iPhone

O Safari só libera o microfone em páginas seguras (`https`).

- **Pela rede de casa:** deixe o `iniciar.bat` aberto no computador, com o celular no mesmo Wi-Fi, e abra no
  Safari o endereço `https://...:8443` que aparece na janela preta. O aviso de certificado é esperado, porque ele
  foi criado no seu computador: toque em **Mostrar Detalhes** e depois em **visitar este site**.
- **Pela internet:** a pasta `app/` pode ser hospedada em qualquer serviço com https. A automação em
  `.github/workflows/publicar.yml` publica no GitHub Pages a cada envio para a branch `main`. Esse endereço é
  público para quem o tiver.

No menu de compartilhar do Safari, **Adicionar à Tela de Início** cria o ícone do app.

### Para o microfone ouvir bem

- Celular apoiado a uns 50 cm do violão, com a tela virada para você.
- **Pode usar sem fone.** O app conhece o som que ele mesmo toca e o retira do microfone.
- Evite fone Bluetooth: ele troca o microfone do celular pelo do fone, que é pior para violão.
- Violão afinado. O app compara a altura do que você toca com a nota pedida.

## O que você aprende

| Fase | Aulas | O que toca no fim |
|---|---|---|
| Primeiras melodias | 1 a 6 | Ode à Alegria, Jingle Bells, Parabéns, O Rei da Montanha |
| Acordes que viram música | 7 a 10 | Você faz os acordes e o app faz a melodia: Noite Feliz, Parabéns |
| A mão do ritmo | 11 a 14 | Para baixo, para cima e o ritmo ↓ ↓↑ ↑↓↑, até Amazing Grace |
| Som de violeiro | 15 e 16 | House of the Rising Sun dedilhada e Für Elise |

Cada aula segue a mesma ordem: ouvir, fazer sem relógio, repetir só o pedaço difícil, tocar devagar com a banda e
apresentar. A apresentação é gravada para você se ouvir.

As melodias escritas no app são de domínio público. O app não tem letras.

### Treino da batida

Fica na tela **Aulas**, logo abaixo da próxima aula, e pode ser feito desde o primeiro dia: os quatro primeiros dos
sete passos são com as cordas abafadas, sem acorde. Poucos minutos por dia bastam.

1. **Olhe a mão.** Ela desce e sobe sem parar, com o "1 e 2 e 3 e 4 e" acendendo embaixo.
2. **No seu tempo.** O ritmo vem em pedaços (↓ ↓↑, depois ↑↓↑) e o app espera cada batida. Ele mede a sua velocidade.
3. **Com o tique.** Começa nessa velocidade. Três voltas boas aceleram; duas ruins freiam.
4. **Só o que falhou.** O app diz qual batida faltou ("a subida depois do 3") e, se ela faltar quatro vezes seguidas,
   separa aquele pedaço.
5. **Com acorde.** Primeiro Em parado, depois Em e G, e por fim os quatro acordes de Wonderwall a 87 por minuto.

## As suas músicas

Em **Músicas** estão Hurt, Knockin' on Heaven's Door, A Horse With No Name, Wonderwall, Tempo Perdido,
Pais e Filhos, Stand By Me e Let It Be, e dá para adicionar outras informando os acordes.

Escolha o seu arquivo de áudio na página da música. O app acha o andamento e cada troca de acorde, e monta um curso
curto para tocar **com a gravação original**: a gravação espera você trocar de acorde, depois segue devagar e
depois na velocidade normal.

- O arquivo fica só no aparelho. No computador, também vale colocá-lo em `musicas-originais/`, que nunca vai para o GitHub.
- Se a música pede capotraste e você não tem um, o app desce o tom da gravação.
- Em gravações com muitos instrumentos a análise pode errar trechos, e o app avisa quando desconfia do resultado.

## Limites conhecidos

- O microfone não distingue palhetada para baixo de palhetada para cima. O app confere o tempo; as setas guiam a direção.
- A mesma nota uma oitava acima ou abaixo costuma ser aceita.
- O app não vê a sua mão. Postura e posição do pulso ficam de fora.
- A escuta foi medida com gravações de violão de verdade, mas não com o seu violão e o seu iPhone.

## Como o app escuta

1. **Tira o próprio som.** Um filtro adaptativo aprende como o alto-falante chega ao microfone e subtrai a música
   do app. O que escapa do filtro é tratado como ruído, faixa por faixa, para a banda não passar por aluno.
   O mesmo cálculo mede o atraso do aparelho, então não há tela de sincronização.
2. **Nota.** Duas testemunhas: a altura do som (YIN) e o que nasceu no espectro depois da palhetada, para funcionar
   com outras cordas ainda soando.
3. **Acorde.** Um classificador treinado com 2.451 acordes gravados por 6 violonistas.
4. **Volume.** Todos os limites são relativos ao volume do momento. A versão antiga usava limites fixos e ficava
   surda no volume real de um celular.

Tudo roda no aparelho. Nenhum áudio é enviado.

### Testes

```bash
node testes/teste-escuta.js    # notas e acordes em volume de celular, com e sem música no alto-falante
node testes/teste-eco.js       # aluno mudo com a banda tocando: nada pode contar como dele
node testes/teste-batida.js    # as decisões do treino da batida: acelerar, frear, separar o pedaço
node testes/teste-musicas.js   # melodias, acordes e aulas coerentes entre si
node testes/teste-analise.js   # análise de gravação contra a linha do tempo de Hurt revisada à mão
```

`testes/aluno-virtual.js` é um aluno robô que faz as aulas inteiras no navegador, com o som do alto-falante vazando
no microfone. Os resultados medidos estão no fim do [PESQUISA.md](PESQUISA.md).

## Arquivos

```
app/js/teoria.js, dsp.js        notas, acordes e espectro
app/js/cancelador.js            tira do microfone a música do alto-falante
app/js/escuta.js                julga notas e acordes
app/js/captura.js, som.js       microfone, violão gravado, banda
app/js/musicas.js, aulas.js     melodias e o caminho das 16 aulas
app/js/aula.js                  o motor de cada passo da aula
app/js/batida.js                a mão animada e o treino da batida
app/js/minhas.js, analise.js    músicas do usuário e análise da gravação
app/js/braco.js, pauta.js, figuras.js   desenhos
app/js/app.js, ui.js, estado.js telas e progresso
app/sons/violao.mp3             notas de violão (GuitarSet, CC BY 4.0)
servidor.js, iniciar.bat        servidor local
```

Para criar uma aula, copie um bloco em `app/js/aulas.js`. Para uma melodia, `app/js/musicas.js`.
Ao mudar o app, suba a versão do cache em `app/sw.js` e o `VERSAO` em `app/js/app.js`.

## Créditos

Sons de violão e dados de treino: **GuitarSet** (Xi, Bittner, Pauwels, Ye, Bello, ISMIR 2018), licença CC BY 4.0,
https://zenodo.org/records/3371780. As notas foram recortadas, niveladas e comprimidas.
