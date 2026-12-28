// O Bigode Diário (sorteado a cada missão) e o caderno de escândalos do Prefeito
import { pick } from './util.js';
export const ESCANDALOS = [
  ['🥸', 'O bigode é de mentira!', 'Aos domingos o Prefeito usa um bigode postiço. Semana passada ele colou de cabeça para baixo e ninguém teve coragem de avisar.'],
  ['🧸', 'Ricardo, o ursinho', 'O Prefeito só dorme abraçado com um ursinho chamado Ricardo. Ricardo tem salário, crachá e sala na Prefeitura.'],
  ['🦋', 'Terror de asas', 'O Prefeito tem medo de borboleta. Quando uma entrou no gabinete, ele fez a reunião inteira embaixo da mesa.'],
  ['🍦', 'O ladrão da geladeira', 'Quem comeu o sorvete da festa da cidade? Foi o Prefeito, às 3 da manhã, de pantufa de coelho. Ele culpou um pinguim.'],
  ['🐔', 'Discurso para as galinhas', 'O Prefeito treina todos os discursos no galinheiro. Uma galinha já pediu para ele falar mais curto.'],
  ['🩲', 'A cueca da sorte', 'Em dia de eleição ele usa a mesma cueca de bolinha desde 1987. Ela já consegue andar sozinha.'],
  ['🛁', 'Imposto do patinho', 'O Prefeito tem 214 patinhos de borracha e comprou todos com o dinheiro do “conserto da banheira pública”. A cidade não tem banheira pública.'],
  ['🎤', 'Cantor de chuveiro', 'Ele gravou um disco secreto chamado “Bigodão Romântico”. Vendeu uma cópia. Para a mãe dele. Com desconto.'],
  ['🧦', 'Meias trocadas', 'O Prefeito não sabe amarrar o sapato. Por isso existe o Secretário Oficial do Cadarço, com carro e motorista.'],
  ['🥦', 'Brócolis no vaso', 'Todo almoço o Prefeito esconde os brócolis no vaso de plantas. Agora o vaso tem músculos.'],
  ['🗿', 'A estátua', 'Ele encomendou uma estátua dele mesmo com 12 metros. O escultor entendeu errado e fez 12 centímetros. Está segurando a porta.'],
  ['💤', 'Reunião importantíssima', 'As reuniões de “assunto urgente” das 14h são soneca. O travesseiro fica na pasta escrita ULTRASSECRETO.'],
  ['🎮', 'Trapaceiro!', 'O Prefeito perdeu no dominó para uma criança de 5 anos e mandou proibir o dominó por uma semana.'],
  ['🐌', 'Corrida de caracol', 'Ele apostou a fonte da praça numa corrida de caracóis. O caracol dele parou para almoçar.'],
  ['🧁', 'Bolo de aniversário', 'O Prefeito faz aniversário quatro vezes por ano para ganhar mais bolo. Pela conta, ele tem 236 anos.'],
  ['📺', 'Fã número 1', 'O gabinete fecha às 16h em ponto. Não é segurança: é a hora do desenho animado dele.'],
  ['🦆', 'O vice é um pato', 'O vice-prefeito está viajando há três anos. Quem assina os papéis é um pato chamado Doutor Quá.'],
  ['🎩', 'Dentro da cartola', 'Ninguém sabe o que tem na cartola do Prefeito. Nós vimos: é um sanduíche. E, embaixo, outro sanduíche.'],
  ['🚲', 'Rodinhas', 'O Prefeito ainda anda de bicicleta com rodinha. São quatro rodinhas. E um guarda segurando atrás.'],
  ['📏', 'Um pouco menor', 'Na foto oficial o Prefeito está em cima de dois caixotes e de um guarda chamado Osmar.'],
  ['🧽', 'A praça brilhante', 'Ele disse que lavou a praça com as próprias mãos. A foto mostra a chuva. E ele de guarda-chuva.'],
  ['🐱', 'O maior segredo', 'Dentro do armário do gabinete existe uma camiseta escrita “EU AMO GATINHOS”. Está bem usada.'],
  ['🍕', 'Obra parada', 'A “ponte nova” custou 300 pizzas. Não tem ponte. Mas sobraram duas fatias.'],
  ['🌧️', 'Multa para a nuvem', 'O Prefeito multou uma nuvem por estacionar em cima do piquenique dele. A nuvem recorreu e ganhou.'],
  ['🕺', 'Dança secreta', 'Quando ganha uma estrelinha na lição, o Prefeito faz a dancinha do robô. A lição é de caligrafia.'],
  ['🥕', 'O sósia', 'No desfile, quem acenou da varanda foi um boneco com cenoura no nariz. Todos acharam o Prefeito mais simpático.']
];
const MAN = {
  fonte: g => [`${g} transforma praça em piscina!`, 'Peixes da fonte agradecem o novo espaço. Prefeito agora só anda de boia.'],
  casa0: g => ['Bilhete misterioso causa briga de vizinhos', `Dona Clotilde culpa Seu Osvaldo. ${g} foi visto assobiando e olhando para o céu.`],
  prefeito: () => ['Vaza o caderno secreto!', 'Prefeito nega tudo, menos a parte do sorvete. Ursinho Ricardo não quis dar entrevista.'],
  fogo2: g => ['Pizza sabor carvão vira moda', `Chef ${g} promete novo prato: lasanha de fumaça. Bombeiros pediram para viagem.`],
  feira: g => ['Chuva de laranja na Feirinha', `Tomate foi parar em outro bairro e mandou postal. ${g} levou 7 bananas e nenhuma culpa.`],
  rato2: g => ['Ratinhos fazem fila no mercado', `Eles pegaram senha e esperaram a vez. ${g} foi eleito cliente do mês.`],
  praia: g => ['Castelos desabam no concurso', `Júri dá nota 10 para o buraco que sobrou. ${g} pede para repetir.`],
  fazenda: g => ['Galinhas exigem ônibus com ar', `Estouro da bicharada para o trânsito. Ovelha contou ${g} para dormir.`],
  diversao: g => ['Roda-gigante bate recorde', `Avó de 82 anos deu 40 voltas e quer mais. ${g} vendeu os ingressos.`],
  neve: g => ['Boneco de neve pede demissão', `“Fiquei sem cabeça para isso”, disse ele. ${g} fez strike.`],
  farol: g => ['Farol vira discoteca', `Navio perdido achou o caminho e a pista de dança. DJ ${g} toca de novo hoje.`],
  final: g => [`${g}: A LENDA`, 'Aspirador gigante espirra, cidade comemora e Prefeito pede um abraço.']
};
const EXTRA = g => [[`${g} ataca de novo!`, 'Testemunha viu “uma coisa fofa correndo”. A polícia procura uma almofada.'], ['Confusão sem fim', `Moradores já marcam no calendário o horário do ${g}.`], ['Mais uma do bigodudo de quatro patas', 'Especialistas explicam: “É um gato. É isso.”']];
const SEC = {
  'Previsão do tempo': ['Chuva de peixinhos à tarde. Leve um balde.', 'Sol forte, com chance de soneca no telhado.', 'Vento sul de 3 miados por hora.', 'Neblina de farinha perto da padaria.', 'Hoje faz um calor de fritar sardinha.', 'Nuvem em formato de rabo às 15h.'],
  'Horóscopo dos gatos': ['Leão: você é um gato. Pare de se achar.', 'Peixes: cuidado! Você é o almoço.', 'Touro: evite bandeiras vermelhas e novelos.', 'Gêmeos: dois pratos de ração hoje. Aproveite!', 'Câncer: ande de lado, ninguém vai notar.', 'Aquário: olhe para ele o dia inteiro.'],
  'Classificados': ['VENDO sofá pouco arranhado (só na frente, atrás e dos lados).', 'PROCURO meia esquerda. Tratar com o pé direito.', 'TROCO irmão mais novo por bicicleta. Urgente.', 'ALUGO caixa de papelão, linda vista para outra caixa.', 'PERDI meu dente. Se achar, avise a fada.', 'COMPRO silêncio. Pago em bolo. Assina: Dona Neusa.'],
  'Receita do dia': ['Bolo de nada: não misture nada, não asse e coma o vento.', 'Sopa de letrinhas: se formar “SOCORRO”, sopre antes.', 'Suco de gelo: espere. Pronto.', 'Pipoca voadora: esqueça a tampa.', 'Sanduíche de sanduíche: coloque um dentro do outro.'],
  'Esportes': ['Tartarugas empatam corrida. Resultado sai na terça.', 'Final de esconde-esconde cancelada: ninguém achou os jogadores.', 'Galinha faz gol de bico e pede música.', 'Pombos vencem no vôlei por 21 a pão.', 'Campeonato de cochilo tem vencedor. Falta acordá-lo.'],
  'Carta do leitor': ['“Meu cachorro late para o jornal. Ele leu e não gostou.” (Beto, 9 anos)', '“O guarda dormiu e eu cantei parabéns para ele.” (Lia, 7 anos)', '“Quero ser gato quando crescer. Minha mãe disse para eu tentar dentista.” (Caio, 8 anos)', '“A estátua piscou para mim. Juro.” (Duda, 8 anos)'],
  'Piada da edição': ['O que o gato disse no computador? “Cadê o mouse?”', 'Por que o livro de matemática chorou? Tinha muitos problemas.', 'O que é um pontinho amarelo na cadeia? Um milho detido.', 'Qual é o cúmulo da rapidez? Fechar a gaveta com a chave dentro.', 'O que o tomate foi fazer no banco? Tirar extrato.'],
  'Utilidade pública': ['Guardas ganham botas novas. São as duas do pé esquerdo.', 'Prefeitura avisa: miar depois das 22h só afinado.', 'O bueiro da praça está em obras. O jacaré se mudou.', 'Falta de luz? Comam cenoura, diz o Prefeito.', 'Placa “não pise na grama” foi pisada. Era grama.']
};
export class Jornal {
  constructor(g) { this.g = g; g.jornal = this; }
  // sorteia sem repetir até acabar a lista
  tira(k, L) { const s = this.g.save.vistos ||= {}; let v = s[k] ||= []; if (v.length >= L.length) v = s[k] = v.slice(-1); const o = L.map((_, i) => i).filter(i => !v.includes(i)), i = pick(o); v.push(i); return i; }
  nova(id) {
    const g = this.g, s = g.save, n = s.ed = (s.ed || 0) + 1, [a, b] = MAN[id] ? MAN[id](g.nome) : pick(EXTRA(g.nome)), K = Object.keys(SEC).sort(() => Math.random() - .5).filter(k => !(s.ult || []).includes(k)).slice(0, 3); s.ult = K; s.jornal = { n, a, b, it: K.map(k => [k, SEC[k][this.tira(k, SEC[k])]]) }; g.persist(); return s.jornal;
  }
  get atual() { return this.g.save.jornal || this.nova(''); }
  escandalo() { const s = this.g.save, L = s.esc ||= [], f = ESCANDALOS.map((_, i) => i).filter(i => !L.includes(i)); const i = f.length ? pick(f) : pick(L.slice(0, -1)); if (f.length) L.push(i); else { L.splice(L.indexOf(i), 1); L.push(i); } this.g.persist(); if (L.length >= 12) this.g.ui.conquista('fofoca'); return L.length - 1; }
}
