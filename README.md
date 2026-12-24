# Calculadora de Média Escolar

Comecei esta calculadora em 2023, no primeiro semestre de Análise e Desenvolvimento de Sistemas. A primeira versão pedia as notas em caixas de diálogo. Hoje dá para comparar pesos e mudar a média de aprovação no próprio formulário.

[**Experimentar a calculadora de médias →**](https://luizchockt.github.io/Media-Escolar-Calc/)

![Interface da calculadora de médias](./assets/screenshot.png)

## O que faz

- Aceita de uma a doze avaliações, com notas entre 0 e 10.
- Calcula média simples quando todos os pesos são iguais ou ponderada quando diferem.
- Aceita decimais com ponto ou vírgula e valida campos vazios, notas fora do intervalo e pesos não positivos.
- Permite configurar as médias mínimas de aprovação e recuperação.
- Identifica a média como simples ou ponderada conforme os pesos informados.
- Usa labels associados aos campos, foco visível e temas claro e escuro.

## Fórmula e critérios

```text
média = soma(nota × peso) / soma(pesos)
```

Exemplo: notas **8** e **5**, com pesos **2** e **1**, geram média **7**.

Por padrão, a aprovação começa em 7 e a recuperação em 5. Tu podes ajustar os dois limites. A classificação usa a média exata, e a tela mostra até quatro casas decimais.

Se o arredondamento mudar a interpretação do resultado, a tela indica de que lado do limite a média ficou. Por exemplo, **6,99999** aparece como **< 7,00** e continua na faixa de recuperação.

## Executar

```bash
git clone https://github.com/LuizChockt/Media-Escolar-Calc.git
cd Media-Escolar-Calc
python -m http.server 8000
```

Abre **http://localhost:8000**. É necessário servir por HTTP porque a aplicação usa módulos JavaScript. Também é possível usar Live Server.

## Testar

```bash
# Node.js 22 ou superior; sem dependências npm
npm test
```

Os testes verificam médias simples e ponderadas, decimais, limites de classificação, critérios alterados e entradas inválidas. O workflow incluído executa os testes em pushes e pull requests.

## Organização

- `index.html`: estrutura e formulário.
- `styles.css`: interface responsiva e temas.
- `src/grades.mjs`: validação e cálculo, sem dependência do DOM.
- `src/app.mjs`: campos dinâmicos, eventos e exibição.
- `tests/grades.test.mjs`: testes de comportamento.

## Limites

Esta ferramenta simula regras baseadas na média. Não considera frequência, substituição de notas, arredondamentos específicos da instituição ou cálculo de prova final. As notas não são persistidas nem transmitidas para um servidor.

## Licença

[Apache License 2.0](./LICENSE), preservada do projeto original. A fonte Manrope segue a licença em [assets/OFL-Manrope.txt](./assets/OFL-Manrope.txt).
