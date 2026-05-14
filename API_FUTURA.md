# API futura sugerida

Este arquivo serve como base para quando o backend for criado.

## Usuários

### POST /login
Autentica usuário.

### POST /usuarios
Cadastra paciente.

### GET /usuarios
Lista usuários/pacientes.

## Consultas

### POST /consultas
Cria nova consulta.

### GET /consultas
Lista consultas.

### PUT /consultas/:id
Remarca consulta.

### DELETE /consultas/:id
Cancela consulta.

## Prontuários

### POST /prontuarios
Cadastra prontuário.

### GET /prontuarios/:pacienteId
Lista histórico do paciente.

## Sincronização

### POST /sync/consulta
Recebe consulta replicada de outra clínica.

### POST /sync/paciente
Recebe paciente replicado de outra clínica.

## Simulação de nós

- API Clínica A: http://localhost:3000
- API Clínica B: http://localhost:3001

Cada clínica pode ter banco próprio. Quando uma consulta é criada na Clínica A, ela pode ser enviada para a Clínica B por meio dos endpoints de sincronização.
