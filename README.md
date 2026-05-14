# OdontoSync

Sistema front-end para agendamento odontológico, prontuário e simulação de arquitetura distribuída entre clínicas.

## Objetivo

O projeto simula um sistema distribuído onde duas clínicas funcionam como nós independentes. O usuário pode acessar como doutor ou paciente, cadastrar consultas, remarcar, cancelar, registrar prontuários e simular sincronização entre clínicas.

## Tecnologias usadas

- HTML5
- CSS3
- JavaScript puro
- LocalStorage para persistência local
- Ícones Tabler via CDN

## Acessos de teste

### Doutor
- Usuário: `doutor`
- Senha: `123`

### Paciente
- Usuário: `paciente`
- Senha: `123`

## Funcionalidades

### Paciente
- Login e cadastro
- Escolha da clínica principal
- Agendamento de consulta
- Remarcação e cancelamento
- Visualização das próprias consultas
- Próxima consulta no painel inicial

### Doutor
- Dashboard com métricas
- Agenda de hoje
- Listagem de pacientes
- Listagem de consultas
- Cadastro de prontuários
- Tela de sincronização
- Simulação de Clínica B online/offline
- Exportação dos dados em JSON
- Restauração dos dados de demonstração

## Conceitos distribuídos simulados

- Nós independentes: Clínica A e Clínica B
- Replicação de consultas
- Consistência eventual
- Falha de nó remoto
- Fila de sincronização pendente

## Como executar

1. Baixe os arquivos do projeto.
2. Abra a pasta no VS Code.
3. Abra o arquivo `index.html` no navegador.
4. Faça login com um dos usuários de teste.

## Observação importante

Este projeto ainda não possui backend. Os dados são salvos no navegador usando localStorage. A próxima etapa natural é criar uma API em Node.js/Express e conectar o front-end a um banco de dados.
