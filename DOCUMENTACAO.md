# Documentação do Projeto

## Visão geral

O OdontoSync é um protótipo acadêmico de sistema distribuído para clínicas odontológicas. Ele foi desenvolvido em front-end puro e simula o comportamento de múltiplas clínicas com sincronização de dados.

## Entidades principais

### Usuário
Representa quem acessa o sistema.

Campos usados:
- usuario
- senha
- tipo
- nome
- cpf
- clinica

### Paciente
Representa uma pessoa cadastrada para agendamento.

Campos usados:
- nome
- cpf
- usuario
- clinica

### Consulta
Representa o agendamento odontológico.

Campos usados:
- id
- paciente
- cpf
- usuarioPaciente
- dentista
- data
- hora
- clinica
- sincronizado
- status

### Prontuário
Representa o histórico clínico do paciente.

Campos usados:
- paciente
- cpf
- usuarioPaciente
- procedimento
- descricao

## Regras aplicadas

- Paciente só vê as próprias consultas.
- Doutor vê pacientes, consultas e prontuários.
- Não é permitido agendar datas ou horários passados.
- Não é permitido marcar duas consultas para o mesmo dentista, clínica, data e horário.
- Não é permitido o mesmo paciente marcar duas consultas no mesmo horário.
- Consultas novas e remarcadas ficam pendentes de sincronização.
- Se a Clínica B estiver offline, a sincronização não é concluída.

## Simulação distribuída

O sistema considera:

- Clínica A: localhost:3000
- Clínica B: localhost:3001

No front-end, isso é representado visualmente. A sincronização marca consultas pendentes como sincronizadas, simulando a replicação entre os nós.

## Próxima etapa

Implementar backend com:

- Node.js
- Express
- SQLite, PostgreSQL ou MySQL
- JWT
- APIs REST
- Dois bancos simulando Clínica A e Clínica B
