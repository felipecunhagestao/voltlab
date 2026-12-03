# Sites demo por nicho

Exemplos usados na prospecção da Volt Lab. Dados fictícios (nome, número, endereço, depoimentos e preços de exemplo).

| Nicho | Link | Dados |
|---|---|---|
| Estética automotiva | https://felipecunhagestao.github.io/voltlab/demos/estetica-automotiva/ | `estetica-automotiva.json` |
| Banho e tosa | https://felipecunhagestao.github.io/voltlab/demos/banho-e-tosa/ | `banho-e-tosa.json` |

Barbearia continua no repositório próprio: https://felipecunhagestao.github.io/cerrado-barber-club/

Para mudar um demo: edite o JSON e rode, nesta pasta:

```
node gerar.js estetica-automotiva.json --saida estetica-automotiva
node gerar.js banho-e-tosa.json --saida banho-e-tosa
```

`gerar.js` é cópia do gerador do cerrado-barber-club, com um campo a mais: `hero.ornamento` aceita `"tesoura"`, `"carro"` ou `"pata"` (desenho ao fundo).
