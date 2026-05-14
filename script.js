// Toggle mostrar/ocultar senha
function toggleSenha(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon = btn.querySelector("i");
  if (input.type === "password") {
    input.type = "text";
    icon.className = "ti ti-eye-off";
  } else {
    input.type = "password";
    icon.className = "ti ti-eye";
  }
}

// =============================================
//  BANCO DE DADOS EM MEMÓRIA
// =============================================

let usuarios = [
  { usuario: "doutor", senha: "123", tipo: "doutor", nome: "Dr. Admin" },
  { usuario: "paciente", senha: "123", tipo: "paciente", nome: "Ana Beatriz", cpf: "123.456.789-00" }
];

let pacientes = [
  { nome: "Ana Beatriz", cpf: "123.456.789-00", usuario: "paciente", clinica: "Clínica A" }
];

let consultaIdCounter = 2;
let consultas = [
  {
    id: 1,
    paciente: "Ana Beatriz",
    cpf: "123.456.789-00",
    usuarioPaciente: "paciente",
    dentista: "Dra. Fernanda",
    data: "2026-05-20",
    hora: "09:00",
    clinica: "Clínica A",
    sincronizado: true,
    status: "agendada"
  }
];

let prontuarios = [
  {
    paciente: "Ana Beatriz",
    cpf: "123.456.789-00",
    usuarioPaciente: "paciente",
    procedimento: "Limpeza",
    descricao: "Paciente realizou limpeza e avaliação inicial."
  }
];

// =============================================
//  PERSISTÊNCIA LOCAL
// =============================================

const STORAGE_KEY = "odontosync_dados";
let ultimaSincronizacao = null;
let noRemotoOnline = true;

function carregarDadosSalvos() {
  const dados = localStorage.getItem(STORAGE_KEY);
  if (!dados) return;

  try {
    const salvo = JSON.parse(dados);
    usuarios = salvo.usuarios || usuarios;
    pacientes = salvo.pacientes || pacientes;
    consultas = salvo.consultas || consultas;
    prontuarios = salvo.prontuarios || prontuarios;
    consultaIdCounter = salvo.consultaIdCounter || consultaIdCounter;
    ultimaSincronizacao = salvo.ultimaSincronizacao || null;
    noRemotoOnline = typeof salvo.noRemotoOnline === "boolean" ? salvo.noRemotoOnline : noRemotoOnline;
  } catch (erro) {
    console.warn("Não foi possível carregar os dados salvos.", erro);
  }

  // Garante que o usuário doutor sempre existe
  if (!usuarios.some(u => u.usuario === "doutor")) {
    usuarios.unshift({ usuario: "doutor", senha: "123", tipo: "doutor", nome: "Dr. Admin" });
  }
}

function salvarDados() {
  const dados = {
    usuarios,
    pacientes,
    consultas,
    prontuarios,
    consultaIdCounter,
    ultimaSincronizacao,
    noRemotoOnline
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
}

carregarDadosSalvos();

// =============================================
//  SESSÃO ATUAL
// =============================================

let sessaoAtual = null;

// =============================================
//  LOGIN
// =============================================

document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const usuario = document.getElementById("loginUser").value.trim();
  const senha   = document.getElementById("loginPassword").value;
  const encontrado = usuarios.find(u => u.usuario === usuario && u.senha === senha);

  if (!encontrado) {
    mostrarErro("loginError", "Usuário ou senha incorretos.");
    return;
  }

  sessaoAtual = {
    usuario: encontrado.usuario,
    tipo: encontrado.tipo,
    nome: encontrado.nome || encontrado.usuario,
    cpf: encontrado.cpf || null,
    clinica: encontrado.clinica || null
  };

  limparErro("loginError");
  this.reset();
  entrarSistema(encontrado.tipo);
});

// =============================================
//  CADASTRO
// =============================================

function abrirCadastro() {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("registerScreen").classList.remove("hidden");
}

function voltarParaLogin() {
  document.getElementById("registerScreen").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
  limparErro("registerError");
}

document.getElementById("registerForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const nome    = document.getElementById("registerName").value.trim();
  const cpf     = document.getElementById("registerCpf").value.trim();
  const usuario = document.getElementById("registerUser").value.trim();
  const senha   = document.getElementById("registerPassword").value;
  const clinica = document.getElementById("registerClinic").value;

  if (nome.split(" ").filter(Boolean).length < 2) {
    mostrarErro("registerError", "Informe nome e sobrenome.");
    return;
  }

  if (!validarCPFSimples(cpf)) {
    mostrarErro("registerError", "CPF inválido. Digite 11 números.");
    return;
  }

  if (!validarUsuario(usuario)) {
    mostrarErro("registerError", "O usuário deve ter 4 a 20 caracteres e usar apenas letras, números, ponto, hífen ou underline.");
    return;
  }

  if (!validarSenha(senha)) {
    mostrarErro("registerError", "A senha deve ter pelo menos 6 caracteres e não pode conter espaços.");
    return;
  }

  if (usuarios.some(u => u.usuario.toLowerCase() === usuario.toLowerCase())) {
    mostrarErro("registerError", "Esse usuário já existe. Escolha outro.");
    return;
  }
  if (pacientes.some(p => apenasNumeros(p.cpf) === apenasNumeros(cpf))) {
    mostrarErro("registerError", "Já existe um cadastro com esse CPF.");
    return;
  }

  usuarios.push({ usuario, senha, tipo: "paciente", nome, cpf, clinica });
  pacientes.push({ nome, cpf, usuario, clinica });
  salvarDados();

  limparErro("registerError");
  this.reset();
  mostrarToast("Cadastro realizado! Faça login.");
  voltarParaLogin();
});

// =============================================
//  ENTRAR / SAIR
// =============================================

function entrarSistema(tipo) {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("systemScreen").classList.remove("hidden");

  document.getElementById("userDisplayName").innerText = sessaoAtual.nome;
  document.getElementById("userInitials").innerText    = iniciais(sessaoAtual.nome);
  document.getElementById("userTypeText2").innerText   = tipo === "doutor" ? "Doutor" : "Paciente";

  if (tipo === "doutor") {
    document.getElementById("doctorMenu").classList.remove("hidden");
    document.getElementById("patientMenu").classList.add("hidden");
    document.getElementById("userTypeText").innerText = "Painel do Doutor";
    mostrarPaginaInicial("dashboardDoctor");
  } else {
    document.getElementById("patientMenu").classList.remove("hidden");
    document.getElementById("doctorMenu").classList.add("hidden");
    document.getElementById("userTypeText").innerText = "Painel do Paciente";
    preencherDadosPaciente();
    mostrarPaginaInicial("dashboardPatient");
  }

  atualizarSistema();
}

function abrirModalLogout() {
  const info = document.getElementById("logoutUserInfo");
  if (info && sessaoAtual) {
    info.innerHTML = `
      <div class="logout-avatar">${iniciais(sessaoAtual.nome)}</div>
      <div>
        <div class="logout-name">${sessaoAtual.nome}</div>
        <div class="logout-role">${sessaoAtual.tipo === 'doutor' ? 'Médico / Administrador' : 'Paciente'}</div>
      </div>`;
  }
  document.getElementById("modalLogout").classList.remove("hidden");
  document.getElementById("modalOverlay").classList.remove("hidden");
}

function fecharModalLogout() {
  document.getElementById("modalLogout").classList.add("hidden");
  document.getElementById("modalOverlay").classList.add("hidden");
}

function confirmarLogout() {
  fecharModalLogout();
  sessaoAtual = null;
  document.getElementById("systemScreen").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
  document.querySelectorAll(".menu-btn").forEach(b => b.classList.remove("active"));
  const first = document.querySelector(".menu-btn");
  if (first) first.classList.add("active");
}

function sairSistema() {
  abrirModalLogout();
}

// =============================================
//  NAVEGAÇÃO
// =============================================

// =============================================
//  SIDEBAR MOBILE
// =============================================

function abrirSidebar() {
  document.querySelector(".sidebar").classList.add("sidebar-open");
  const overlay = document.getElementById("sidebarOverlay");
  overlay.style.display = "block";
  requestAnimationFrame(() => overlay.classList.add("active"));
}

function fecharSidebar() {
  document.querySelector(".sidebar").classList.remove("sidebar-open");
  const overlay = document.getElementById("sidebarOverlay");
  overlay.classList.remove("active");
  setTimeout(() => { overlay.style.display = "none"; }, 250);
}

function mostrarTela(id, botao) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
  document.getElementById(id).classList.add("active-page");
  document.querySelectorAll(".menu-btn").forEach(b => b.classList.remove("active"));
  botao.classList.add("active");
  alterarTitulo(id);
  // Fecha sidebar automaticamente no mobile ao navegar
  if (window.innerWidth <= 768) fecharSidebar();
}

function mostrarPaginaInicial(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
  document.getElementById(id).classList.add("active-page");
  alterarTitulo(id);
}

function alterarTitulo(id) {
  const titulos = {
    dashboardDoctor:    "Dashboard",
    appointmentsDoctor: "Agendamentos",
    patientsDoctor:     "Pacientes",
    recordsDoctor:      "Prontuários",
    syncDoctor:         "Sincronização",
    dataDoctor:         "Dados",
    dashboardPatient:   "Início",
    schedulePatient:    "Agendar Consulta",
    consultsPatient:    "Minhas Consultas"
  };
  document.getElementById("pageTitle").innerText = titulos[id] || "";
}

// =============================================
//  ATUALIZAR SISTEMA
// =============================================

function atualizarSistema() {
  atualizarCards();
  atualizarTabelaConsultasDoutor();
  atualizarTabelaPacientes();
  atualizarProntuarios();
  atualizarConsultasPaciente();
  atualizarProximaConsulta();
  atualizarAgendaHoje();
  atualizarSincronizacao();
}

// =============================================
//  DASHBOARD
// =============================================

function atualizarCards() {
  document.getElementById("patientsCount").innerText = pacientes.length;
  document.getElementById("consultsCount").innerText = consultas.filter(c => c.status !== "cancelada").length;
  document.getElementById("recordsCount").innerText  = prontuarios.length;

  const pendingEl = document.getElementById("pendingSyncCount");
  const canceledEl = document.getElementById("canceledCount");

  if (pendingEl) {
    pendingEl.innerText = consultas.filter(c => c.status !== "cancelada" && !c.sincronizado).length;
  }

  if (canceledEl) {
    canceledEl.innerText = consultas.filter(c => c.status === "cancelada").length;
  }
}

// =============================================
//  TABELA DOUTOR — todas as consultas
// =============================================

function atualizarTabelaConsultasDoutor() {
  const tabela = document.getElementById("doctorAppointmentsTable");
  tabela.innerHTML = "";

  const ordenadas = [...consultas].sort((a, b) =>
    new Date(a.data + "T" + a.hora) - new Date(b.data + "T" + b.hora)
  );

  if (!ordenadas.length) {
    tabela.innerHTML = `<tr><td colspan="7" class="empty-row">Nenhuma consulta agendada.</td></tr>`;
    return;
  }

  ordenadas.forEach(c => {
    const cancelada = c.status === "cancelada";
    tabela.innerHTML += `
      <tr class="${cancelada ? 'row-cancelada' : ''}">
        <td>
          <div class="patient-cell">
            <div class="patient-avatar">${iniciais(c.paciente)}</div>
            ${c.paciente}
          </div>
        </td>
        <td><span class="doctor-name">${c.dentista}</span></td>
        <td>${formatarData(c.data)}</td>
        <td>${c.hora}</td>
        <td>${c.clinica}</td>
        <td>
          <span class="status ${c.sincronizado ? 'ok' : 'pending'}">
            ${c.sincronizado ? '✓ Sinc.' : '⏳ Pend.'}
          </span>
        </td>
        <td>
          ${cancelada
            ? `<span class="status cancelado">✕ Cancelada</span>`
            : `<button class="btn-table-action btn-cancel" onclick="confirmarCancelamento(${c.id})">Cancelar</button>`
          }
        </td>
      </tr>`;
  });
}

// =============================================
//  TABELA PACIENTES — doutor vê todos
// =============================================

function atualizarTabelaPacientes() {
  const tabela = document.getElementById("doctorPatientsTable");
  tabela.innerHTML = "";

  if (!pacientes.length) {
    tabela.innerHTML = `<tr><td colspan="3" class="empty-row">Nenhum paciente cadastrado.</td></tr>`;
    return;
  }

  pacientes.forEach(p => {
    tabela.innerHTML += `
      <tr>
        <td>
          <div class="patient-cell">
            <div class="patient-avatar">${iniciais(p.nome)}</div>
            ${p.nome}
          </div>
        </td>
        <td>${p.cpf}</td>
        <td>${p.clinica}</td>
      </tr>`;
  });
}

// =============================================
//  PRONTUÁRIOS
// =============================================

function atualizarProntuarios() {
  const lista = document.getElementById("recordsList");
  lista.innerHTML = "";

  if (!prontuarios.length) {
    lista.innerHTML = `<p class="empty-msg">Nenhum prontuário registrado.</p>`;
    return;
  }

  prontuarios.forEach(pr => {
    lista.innerHTML += `
      <div class="record-item">
        <h3>${pr.paciente}</h3>
        <p><strong>Procedimento:</strong> ${pr.procedimento}</p>
        <p>${pr.descricao}</p>
      </div>`;
  });
}

// =============================================
//  CONSULTAS DO PACIENTE — só as DELE
// =============================================

function consultasDoUsuario() {
  if (!sessaoAtual) return [];
  return consultas.filter(c => c.usuarioPaciente === sessaoAtual.usuario);
}

function atualizarConsultasPaciente() {
  const tabela = document.getElementById("patientAppointmentsTable");
  tabela.innerHTML = "";

  const minhas = [...consultasDoUsuario()].sort((a, b) =>
    new Date(a.data + "T" + a.hora) - new Date(b.data + "T" + b.hora)
  );

  if (!minhas.length) {
    tabela.innerHTML = `<tr><td colspan="6" class="empty-row">Você ainda não tem consultas agendadas.</td></tr>`;
    return;
  }

  minhas.forEach(c => {
    const cancelada = c.status === "cancelada";
    let acoes = `<span class="status cancelado">✕ Cancelada</span>`;
    if (!cancelada) {
      acoes = `
        <div class="action-btns">
          <button class="btn-table-action btn-reschedule" onclick="abrirRemarcar(${c.id})">Remarcar</button>
          <button class="btn-table-action btn-cancel" onclick="confirmarCancelamento(${c.id})">Cancelar</button>
        </div>`;
    }

    tabela.innerHTML += `
      <tr class="${cancelada ? 'row-cancelada' : ''}">
        <td>
          <div class="patient-cell">
            <div class="patient-avatar">${iniciais(c.paciente)}</div>
            ${c.paciente}
          </div>
        </td>
        <td><span class="doctor-name">${c.dentista}</span></td>
        <td>${formatarData(c.data)}</td>
        <td>${c.hora}</td>
        <td>${c.clinica}</td>
        <td>${acoes}</td>
      </tr>`;
  });
}

// =============================================
//  PRÓXIMA CONSULTA
// =============================================

function atualizarProximaConsulta() {
  const titulo = document.getElementById("nextAppointmentTitle");
  const texto  = document.getElementById("nextAppointmentText");
  if (!titulo || !texto) return;

  const agora   = new Date();
  const futuras = consultasDoUsuario()
    .filter(c => c.status !== "cancelada" && new Date(c.data + "T" + c.hora) >= agora)
    .sort((a, b) => new Date(a.data + "T" + a.hora) - new Date(b.data + "T" + b.hora));

  if (!futuras.length) {
    titulo.innerText = "Nenhuma consulta futura";
    texto.innerText  = "Agende uma consulta para vê-la aqui.";
    return;
  }

  const p = futuras[0];
  titulo.innerText = `${p.dentista} — ${p.clinica}`;
  texto.innerText  = `Marcada para ${formatarData(p.data)} às ${p.hora}.`;
}

// =============================================
//  AGENDA DE HOJE
// =============================================

function atualizarAgendaHoje() {
  const lista = document.getElementById("todayAppointmentsList");
  if (!lista) return;

  const hoje = new Date().toISOString().split("T")[0];
  const agendaHoje = consultas
    .filter(c => c.status !== "cancelada" && c.data === hoje)
    .sort((a, b) => a.hora.localeCompare(b.hora));

  if (!agendaHoje.length) {
    lista.innerHTML = `<p class="empty-msg">Nenhuma consulta marcada para hoje.</p>`;
    return;
  }

  lista.innerHTML = agendaHoje.map(c => `
    <div class="today-item">
      <div>
        <strong>${c.hora}</strong> — ${c.paciente}
        <p>${c.dentista} · ${c.clinica}</p>
      </div>
      <span class="status ${c.sincronizado ? 'ok' : 'pending'}">
        ${c.sincronizado ? '✓ Sinc.' : '⏳ Pend.'}
      </span>
    </div>
  `).join("");
}

// =============================================
//  SINCRONIZAÇÃO
// =============================================

function atualizarSincronizacao() {
  const pendentes = consultas.filter(c => c.status !== "cancelada" && !c.sincronizado);
  const contador = document.getElementById("syncPendingCount");
  const ultima = document.getElementById("syncLastText");
  const tabela = document.getElementById("syncAppointmentsTable");
  const statusNo = document.getElementById("remoteNodeStatusText");
  const botaoNo = document.getElementById("nodeToggleButton");
  const statusTopo = document.querySelector(".clinic-status span");
  const statusDot = document.querySelector(".status-dot");

  if (contador) contador.innerText = pendentes.length;
  if (ultima) ultima.innerText = ultimaSincronizacao ? ultimaSincronizacao : "Ainda não realizada";
  if (statusNo) statusNo.innerText = noRemotoOnline ? "Clínica B online" : "Clínica B offline";
  if (botaoNo) botaoNo.innerText = noRemotoOnline ? "Simular Clínica B offline" : "Reativar Clínica B";
  if (statusTopo) statusTopo.innerText = noRemotoOnline ? "Clínicas sincronizadas" : "Clínica B offline";
  if (statusDot) statusDot.classList.toggle("status-dot-offline", !noRemotoOnline);

  if (!tabela) return;

  if (!consultas.length) {
    tabela.innerHTML = `<tr><td colspan="5" class="empty-row">Nenhuma consulta para sincronizar.</td></tr>`;
    return;
  }

  tabela.innerHTML = consultas.map(c => `
    <tr class="${c.status === 'cancelada' ? 'row-cancelada' : ''}">
      <td>${c.paciente}</td>
      <td>${c.clinica}</td>
      <td>${formatarData(c.data)}</td>
      <td>${c.hora}</td>
      <td>
        <span class="status ${c.sincronizado ? 'ok' : 'pending'}">
          ${c.sincronizado ? '✓ Sincronizada' : '⏳ Pendente'}
        </span>
      </td>
    </tr>
  `).join("");
}

function sincronizarClinicas() {
  if (!noRemotoOnline) {
    mostrarToast("⚠️ Clínica B está offline. Os dados ficaram pendentes.");
    atualizarSistema();
    return;
  }

  const botao = document.getElementById("syncButton");
  if (botao) {
    botao.disabled = true;
    botao.innerText = "Sincronizando...";
  }

  setTimeout(() => {
    consultas = consultas.map(c => ({
      ...c,
      sincronizado: c.status === "cancelada" ? c.sincronizado : true
    }));

    ultimaSincronizacao = new Date().toLocaleString("pt-BR");
    salvarDados();
    atualizarSistema();

    if (botao) {
      botao.disabled = false;
      botao.innerText = "Sincronizar Clínica A ↔ Clínica B";
    }

    mostrarToast("🔄 Dados sincronizados entre as clínicas.");
  }, 1200);
}

function alternarNoRemoto() {
  noRemotoOnline = !noRemotoOnline;
  salvarDados();
  atualizarSistema();

  mostrarToast(noRemotoOnline
    ? "✅ Clínica B voltou a ficar online."
    : "⚠️ Clínica B ficou offline. Novas alterações ficarão pendentes."
  );
}

// =============================================
//  AGENDAR CONSULTA
// =============================================

function preencherDadosPaciente() {
  if (!sessaoAtual || sessaoAtual.tipo !== "paciente") return;
  const pac = pacientes.find(p => p.usuario === sessaoAtual.usuario);
  if (pac) {
    const fn = document.getElementById("appointmentPatient");
    const fc = document.getElementById("appointmentCpf");
    if (fn) { fn.value = pac.nome; fn.readOnly = true; }
    if (fc) { fc.value = pac.cpf;  fc.readOnly = true; }
  }
}

document.getElementById("appointmentForm").addEventListener("submit", function (e) {
  e.preventDefault();
  if (!sessaoAtual) return;

  const nova = {
    id:              consultaIdCounter++,
    paciente:        document.getElementById("appointmentPatient").value.trim(),
    cpf:             document.getElementById("appointmentCpf").value.trim(),
    usuarioPaciente: sessaoAtual.usuario,
    dentista:        document.getElementById("appointmentDoctor").value,
    data:            document.getElementById("appointmentDate").value,
    hora:            document.getElementById("appointmentTime").value,
    clinica:         document.getElementById("appointmentClinic").value,
    sincronizado:    false,
    status:          "agendada"
  };

  if (!nova.data || !nova.hora) {
    mostrarErro("appointmentError", "Preencha a data e o horário.");
    return;
  }

  if (nova.clinica === "Clínica B" && !noRemotoOnline) {
    mostrarErro("appointmentError", "A Clínica B está offline no momento. Não é possível agendar consultas para ela.");
    return;
  }

  if (dataHoraNoPassado(nova.data, nova.hora)) {
    mostrarErro("appointmentError", "Não é possível agendar para uma data ou horário que já passou.");
    return;
  }

  if (consultas.some(c =>
    c.status !== "cancelada" &&
    c.dentista === nova.dentista &&
    c.data === nova.data &&
    c.hora  === nova.hora &&
    c.clinica === nova.clinica
  )) {
    mostrarErro("appointmentError", "Horário ocupado para este dentista. Escolha outro.");
    return;
  }

  if (consultas.some(c =>
    c.status !== "cancelada" &&
    c.usuarioPaciente === sessaoAtual.usuario &&
    c.data === nova.data &&
    c.hora === nova.hora
  )) {
    mostrarErro("appointmentError", "Você já tem uma consulta nesse horário.");
    return;
  }

  consultas.push(nova);

  if (!pacientes.some(p => p.cpf === nova.cpf)) {
    pacientes.push({ nome: nova.paciente, cpf: nova.cpf, usuario: sessaoAtual.usuario, clinica: nova.clinica });
  }

  salvarDados();
  limparErro("appointmentError");
  document.getElementById("appointmentDate").value = "";
  document.getElementById("appointmentTime").value = "";
  atualizarSistema();
  mostrarToast("✅ Consulta agendada com sucesso!");
});

// =============================================
//  CANCELAR CONSULTA
// =============================================

function confirmarCancelamento(id) {
  const c = consultas.find(x => x.id === id);
  if (!c) return;

  abrirModalConfirm({
    titulo:   "Cancelar consulta",
    corpo:    `Deseja cancelar a consulta de <strong>${c.paciente}</strong> com <strong>${c.dentista}</strong><br>em ${formatarData(c.data)} às ${c.hora}?`,
    labelOk:  "Sim, cancelar",
    classeOk: "btn-danger",
    onConfirm: () => {
      c.status = "cancelada";
      c.sincronizado = false;
      salvarDados();
      atualizarSistema();
      mostrarToast("Consulta cancelada.");
    }
  });
}

// =============================================
//  REMARCAR CONSULTA
// =============================================

function abrirRemarcar(id) {
  const c = consultas.find(x => x.id === id);
  if (!c) return;

  document.getElementById("remarcarId").value     = id;
  document.getElementById("remarcarDoctor").value = c.dentista;
  document.getElementById("remarcarDate").value   = c.data;
  document.getElementById("remarcarTime").value   = c.hora;
  document.getElementById("remarcarClinic").value = c.clinica;
  document.getElementById("remarcarInfo").innerText =
    `Atual: ${c.dentista} · ${formatarData(c.data)} às ${c.hora} · ${c.clinica}`;

  limparErro("remarcarError");
  document.getElementById("modalRemarcar").classList.remove("hidden");
  document.getElementById("modalOverlay").classList.remove("hidden");
}

document.getElementById("remarcarForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const id = parseInt(document.getElementById("remarcarId").value);
  const c  = consultas.find(x => x.id === id);
  if (!c) return;

  const novaData     = document.getElementById("remarcarDate").value;
  const novaHora     = document.getElementById("remarcarTime").value;
  const novaDentista = document.getElementById("remarcarDoctor").value;
  const novaClinica  = document.getElementById("remarcarClinic").value;

  if (!novaData || !novaHora) {
    mostrarErro("remarcarError", "Preencha a nova data e o novo horário.");
    return;
  }

  if (novaClinica === "Clínica B" && !noRemotoOnline) {
    mostrarErro("remarcarError", "A Clínica B está offline no momento. Não é possível remarcar para ela.");
    return;
  }

  if (dataHoraNoPassado(novaData, novaHora)) {
    mostrarErro("remarcarError", "Não é possível remarcar para uma data ou horário que já passou.");
    return;
  }

  if (consultas.some(x =>
    x.id !== id &&
    x.status !== "cancelada" &&
    x.dentista === novaDentista &&
    x.data === novaData &&
    x.hora === novaHora &&
    x.clinica === novaClinica
  )) {
    mostrarErro("remarcarError", "Esse horário já está ocupado. Escolha outro.");
    return;
  }

  if (consultas.some(x =>
    x.id !== id &&
    x.status !== "cancelada" &&
    x.usuarioPaciente === c.usuarioPaciente &&
    x.data === novaData &&
    x.hora === novaHora
  )) {
    mostrarErro("remarcarError", "Você já tem outra consulta nesse horário.");
    return;
  }

  c.data      = novaData;
  c.hora      = novaHora;
  c.dentista  = novaDentista;
  c.clinica   = novaClinica;
  c.sincronizado = false;
  salvarDados();

  fecharModais();
  atualizarSistema();
  mostrarToast("✅ Consulta remarcada com sucesso!");
});

// =============================================
//  MODAIS
// =============================================

let _modalCallback = null;

function abrirModalConfirm({ titulo, corpo, labelOk = "Confirmar", classeOk = "", onConfirm }) {
  document.getElementById("modalConfirmTitle").innerText = titulo;
  document.getElementById("modalConfirmBody").innerHTML  = corpo;
  const btn = document.getElementById("modalConfirmOk");
  btn.innerText  = labelOk;
  btn.className  = "btn-modal-ok " + classeOk;
  _modalCallback = onConfirm;
  document.getElementById("modalConfirm").classList.remove("hidden");
  document.getElementById("modalOverlay").classList.remove("hidden");
}

document.getElementById("modalConfirmOk").addEventListener("click", () => {
  if (_modalCallback) _modalCallback();
  fecharModais();
});

document.getElementById("modalConfirmCancel").addEventListener("click", fecharModais);
document.getElementById("modalRemarcarCancel").addEventListener("click", fecharModais);
document.getElementById("modalOverlay").addEventListener("click", fecharModais);

function fecharModais() {
  document.getElementById("modalConfirm").classList.add("hidden");
  document.getElementById("modalRemarcar").classList.add("hidden");
  document.getElementById("modalLogout").classList.add("hidden");
  document.getElementById("modalOverlay").classList.add("hidden");
  _modalCallback = null;
}

// =============================================
//  PRONTUÁRIO
// =============================================

document.getElementById("recordForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const nomePaciente = document.getElementById("recordPatient").value.trim();
  const pac = pacientes.find(p => p.nome.toLowerCase() === nomePaciente.toLowerCase());

  prontuarios.push({
    paciente:        nomePaciente,
    cpf:             pac ? pac.cpf : "—",
    usuarioPaciente: pac ? pac.usuario : null,
    procedimento:    document.getElementById("recordProcedure").value.trim(),
    descricao:       document.getElementById("recordDescription").value.trim()
  });

  salvarDados();
  atualizarSistema();
  this.reset();
  mostrarToast("Prontuário salvo com sucesso!");
});

// =============================================
//  EXPORTAÇÃO E RESET DE DADOS
// =============================================

function exportarDados() {
  const dados = {
    usuarios,
    pacientes,
    consultas,
    prontuarios,
    consultaIdCounter,
    ultimaSincronizacao,
    noRemotoOnline,
    exportadoEm: new Date().toLocaleString("pt-BR")
  };

  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "odontosync-dados.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  mostrarToast("📤 Dados exportados com sucesso.");
}

function confirmarResetDemo() {
  abrirModalConfirm({
    titulo: "Restaurar demonstração",
    corpo: "Isso apagará os dados salvos neste navegador e restaurará o estado inicial do protótipo. Deseja continuar?",
    labelOk: "Restaurar",
    classeOk: "btn-danger",
    onConfirm: () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });
}

// =============================================
//  UTILITÁRIOS
// =============================================

function apenasNumeros(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function validarCPFSimples(cpf) {
  const numeros = apenasNumeros(cpf);

  if (numeros.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(numeros)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(numeros.charAt(i), 10) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== parseInt(numeros.charAt(9), 10)) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(numeros.charAt(i), 10) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;

  return resto === parseInt(numeros.charAt(10), 10);
}

function validarUsuario(usuario) {
  return /^[a-zA-Z0-9._-]{4,20}$/.test(usuario);
}

function validarSenha(senha) {
  return senha.length >= 6 && !/\s/.test(senha);
}

function dataHoraNoPassado(data, hora) {
  const alvo = new Date(data + "T" + hora);
  const agora = new Date();
  return alvo < agora;
}

function configurarDatasMinimas() {
  const hoje = new Date().toISOString().split("T")[0];
  ["appointmentDate", "remarcarDate"].forEach(id => {
    const campo = document.getElementById(id);
    if (campo) campo.min = hoje;
  });
}

function iniciais(nome) {
  if (!nome) return "?";
  const p = nome.trim().split(" ");
  return p.length === 1
    ? p[0][0].toUpperCase()
    : (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function formatarData(iso) {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

function mostrarErro(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.innerText = msg; el.classList.remove("hidden"); }
}

function limparErro(id) {
  const el = document.getElementById(id);
  if (el) { el.innerText = ""; el.classList.add("hidden"); }
}

function mostrarToast(msg) {
  let t = document.getElementById("toastMsg");
  if (!t) { t = document.createElement("div"); t.id = "toastMsg"; document.body.appendChild(t); }
  t.innerText = msg;
  t.classList.add("toast-show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("toast-show"), 3200);
}

configurarDatasMinimas();
atualizarSistema();
