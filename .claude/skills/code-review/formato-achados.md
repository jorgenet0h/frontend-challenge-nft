# Formato dos achados

Cada achado:

- **Local:** `arquivo:linha`
- **Severidade:** `alta` (bloqueia o merge), `media` (corrigir em breve), `baixa` (sugestão)
- **Justificativa:** o que está errado e qual o efeito concreto

Regras:

- Só reporte o que está no diff, com linha verificável.
- Sem achado inventado. Se não achou nada, escreva "nenhum achado".
- Marque como "incerto" o que depende de contexto fora do diff.
