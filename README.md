# Operação Taiga 2026 (Reimaginação)

Este repositório agora inclui uma versão web do jogo **Operação Taiga** com visual 2D em perspectiva 3D (estilo isométrico), preservando as premissas centrais do projeto original de 2012:

- agente aliado controlado pelo jogador;
- captura de oponentes/terroristas espalhados no mapa;
- presença de animais selvagens hostis com comportamento de perseguição;
- terrenos com regras de navegação (passável, sólido, líquido e depressão);
- níveis de dificuldade afetando vitalidade, quantidade de alvos e agressividade da fauna.

## Como executar

Como é uma aplicação estática, basta servir a pasta do projeto e abrir no navegador:

```bash
python3 -m http.server 4173
```

Depois acesse:

```text
http://localhost:4173
```

## Controles

- `WASD` ou setas: movimentação;
- `Espaço`: pausar/retomar missão;
- `R`: reiniciar missão;
- `1`, `2`, `3`: trocar dificuldade.

## Arquitetura inicial

- `index.html`: estrutura da HUD e canvas;
- `styles.css`: identidade visual "2026";
- `src/game.js`: loop principal, regras de jogo, renderização isométrica e IA simples dos personagens.

> Esta entrega é um **primeiro marco jogável** para a migração tecnológica. O próximo passo recomendado é separar módulos (motor, IA, mapa, UI), adicionar assets dedicados (sprites/animações) e portar com mais fidelidade comportamentos específicos do código Pascal original.
