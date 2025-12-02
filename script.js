// ESTADO GLOBAL
let coursesData = [];
let currentSelectedDay = "SEG"; 

// ---------------------------------------------------------
// 1. INICIALIZAÇÃO & TEMA
// ---------------------------------------------------------
async function initApp() {
    // Recupera preferência de tema
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        updateThemeIcon(true);
    } else {
        document.documentElement.classList.remove('dark');
        updateThemeIcon(false);
    }

    try {
        // Tenta buscar o arquivo externo
        const response = await fetch('data.json');
        if (!response.ok) throw new Error("Erro ao ler arquivo");
        coursesData = await response.json();
    } catch (error) {
        console.warn("Não foi possível carregar 'data.json'. Verifique se está rodando em um servidor local.", error);
        
        // DADOS DE FALLBACK (Para não quebrar a tela se abrir direto no navegador)
        coursesData = [
            { "id": 1, "disciplina": "EXEMPLO - Rodar com Server", "professor": "Sistema", "horarios": [{ "dia": "SEG", "inicio": "00:00", "fim": "00:00", "local": "Erro Fetch" }], "notas": { "p1": 0, "p2": 0, "trabalhos": 0 }, "frequencia": "0/0", "prova_alert": false }
        ];
        // alert("Atenção: Para carregar o arquivo JSON externo, você precisa rodar este projeto em um servidor local (ex: Live Server do VSCode).");
    }

    // Inicializa a UI
    currentSelectedDay = getTodayStr();
    renderDayButtons();
    renderDailySchedule();
    renderGradesList();
}

function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    
    if (isDark) {
        localStorage.theme = 'dark';
        updateThemeIcon(true);
    } else {
        localStorage.theme = 'light';
        updateThemeIcon(false);
    }
}

function updateThemeIcon(isDark) {
    const icon = document.getElementById('theme-icon');
    const text = document.getElementById('theme-text');
    if(isDark) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
        text.innerText = "Modo Claro";
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
        text.innerText = "Modo Escuro";
    }
}

// ---------------------------------------------------------
// 2. CÁLCULO DE NOTA (PESOS)
// ---------------------------------------------------------
function calculateFinalGrade(notas) {
    const mediaProvas = (notas.p1 + notas.p2) / 2;
    const mediaFinal = (mediaProvas * 0.6) + (notas.trabalhos * 0.4);
    return Math.round(mediaFinal);
}

// ---------------------------------------------------------
// 3. UTILITÁRIOS
// ---------------------------------------------------------
function getTodayStr() {
    const days = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];
    const todayIndex = new Date().getDay();
    if (todayIndex === 0 || todayIndex === 6) return "SEG"; 
    return days[todayIndex];
}

// ---------------------------------------------------------
// 4. RENDERIZAÇÃO: AGENDA (Adaptada para Dark Mode)
// ---------------------------------------------------------
function renderDayButtons() {
    const days = ["SEG", "TER", "QUA", "QUI", "SEX"];
    const container = document.getElementById('days-container');
    container.innerHTML = '';

    days.forEach(day => {
        const isActive = (day === currentSelectedDay);
        const btnClass = isActive ? 'day-btn-active' : 'day-btn-inactive';
        container.innerHTML += `
            <button onclick="changeDay('${day}')" 
                class="flex-shrink-0 w-14 h-16 rounded-xl flex flex-col items-center justify-center transition-all duration-200 ${btnClass}">
                <span class="text-xs font-light opacity-80">${day}</span>
                <span class="text-lg font-bold mt-1">•</span>
            </button>
        `;
    });
}

function changeDay(day) {
    currentSelectedDay = day;
    renderDayButtons();
    renderDailySchedule();
}

function renderDailySchedule() {
    const container = document.getElementById('daily-schedule-container');
    container.innerHTML = '';
    const dailyClasses = [];

    coursesData.forEach(course => {
        const schedule = course.horarios.find(h => h.dia === currentSelectedDay);
        if (schedule) {
            dailyClasses.push({ ...course, horarioEspecifico: schedule });
        }
    });

    dailyClasses.sort((a, b) => a.horarioEspecifico.inicio.localeCompare(b.horarioEspecifico.inicio));

    if (dailyClasses.length === 0) {
        container.innerHTML = `<div class="flex flex-col items-center justify-center py-12 text-gray-400"><i class="fas fa-coffee text-4xl mb-3 text-gray-300 dark:text-gray-600"></i><p class="text-sm">Sem aulas.</p></div>`;
        return;
    }

    dailyClasses.forEach(item => {
        const parts = item.disciplina.split(' - ');
        const totalNota = calculateFinalGrade(item.notas);

        let borderClass = 'border-inatel-blue';
        if (totalNota < 60) borderClass = 'border-red-500';
        else if (totalNota < 70) borderClass = 'border-yellow-500';

        const freqParts = item.frequencia.split('/');
        const percent = Math.max(0, 100 - ((parseInt(freqParts[0]) / parseInt(freqParts[1])) * 100));

        container.innerHTML += `
            <div onclick="openClassModal(${item.id}, '${item.horarioEspecifico.dia}')" 
                    class="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border-l-4 ${borderClass} cursor-pointer active:scale-95 transition-transform relative">
                ${item.prova_alert ? `<div class="absolute top-2 right-2 flex items-center gap-1 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded text-xs text-red-600 dark:text-red-400 font-bold border border-red-100 dark:border-red-800 animate-pulse"><i class="fas fa-exclamation-circle"></i> Prova ${item.prova_data}</div>` : ''}
                <div class="flex flex-col mb-2 pr-16">
                    <span class="text-xs font-bold text-gray-400 mb-1">${item.horarioEspecifico.inicio} - ${item.horarioEspecifico.fim}</span>
                    <h3 class="font-bold text-gray-800 dark:text-white leading-tight text-lg">${parts[1]}</h3>
                    <span class="text-xs text-inatel-blue dark:text-blue-300 font-bold mt-1 bg-blue-50 dark:bg-blue-900/30 w-max px-2 py-1 rounded">${parts[0]} • ${item.horarioEspecifico.local}</span>
                </div>
                <div class="flex items-center justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
                    <span>Professor: ${item.professor}</span>
                    <span>Freq: ${item.frequencia}</span>
                </div>
                <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1 mt-2">
                    <div class="bg-inatel-blue dark:bg-blue-500 h-1 rounded-full" style="width: ${percent}%"></div>
                </div>
            </div>
        `;
    });
}

// ---------------------------------------------------------
// 5. RENDERIZAÇÃO: LISTA DE NOTAS (Adaptada)
// ---------------------------------------------------------
function renderGradesList() {
    const container = document.getElementById('grades-list-container');
    container.innerHTML = '';

    coursesData.forEach(course => {
        const parts = course.disciplina.split(' - ');
        const total = calculateFinalGrade(course.notas);

        let colorClass = "text-green-600 dark:text-green-400";
        if(total < 60) colorClass = "text-red-600 dark:text-red-400";
        else if(total < 70) colorClass = "text-yellow-600 dark:text-yellow-400";

        container.innerHTML += `
            <div onclick="openGradesModal(${course.id})" class="flex justify-between items-center bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer active:bg-gray-50 dark:active:bg-gray-700 transition-colors">
                <div class="flex flex-col">
                    <span class="font-semibold text-gray-700 dark:text-gray-200 text-sm truncate pr-2">${parts[1] || course.disciplina}</span>
                    <span class="text-xs text-gray-400">${parts[0]}</span>
                </div>
                <div class="flex items-center gap-3">
                    <span class="font-bold text-xl ${colorClass}">${total}</span>
                    <i class="fas fa-chevron-right text-gray-300 dark:text-gray-600 text-xs"></i>
                </div>
            </div>
        `;
    });
}

// ---------------------------------------------------------
// 6. MODAIS (Lógica Mantida)
// ---------------------------------------------------------
function openClassModal(id, diaEspecifico) {
    const course = coursesData.find(c => c.id === id);
    if(!course) return;
    const schedule = course.horarios.find(h => h.dia === diaEspecifico) || course.horarios[0];
    const parts = course.disciplina.split(' - ');

    document.getElementById('c-modal-code').innerText = parts[0];
    document.getElementById('c-modal-title').innerText = parts[1];
    document.getElementById('c-modal-professor').innerHTML = `<i class="fas fa-chalkboard-teacher mr-1"></i> ${course.professor}`;
    document.getElementById('c-modal-local').innerText = `${schedule.local}`;
    document.getElementById('c-modal-horario').innerText = `${schedule.dia} • ${schedule.inicio} às ${schedule.fim}`;

    const provaAlertEl = document.getElementById('c-modal-prova-alert');
    if(course.prova_alert) {
        provaAlertEl.classList.remove('hidden');
        provaAlertEl.classList.add('flex');
        document.getElementById('c-modal-prova-date').innerText = course.prova_data;
    } else {
        provaAlertEl.classList.add('hidden');
        provaAlertEl.classList.remove('flex');
    }

    document.getElementById('c-modal-faltas').innerText = course.frequencia;
    const freqParts = course.frequencia.split('/');
    const percent = Math.max(0, 100 - ((parseInt(freqParts[0]) / parseInt(freqParts[1])) * 100));
    document.getElementById('c-modal-progress-bar').style.width = `${percent}%`;

    document.getElementById('class-modal').classList.remove('hidden');
}

function openGradesModal(id) {
    const course = coursesData.find(c => c.id === id);
    if(!course) return;

    const n = course.notas;
    const total = calculateFinalGrade(n);
    const parts = course.disciplina.split(' - ');
    
    document.getElementById('g-modal-title').innerText = parts[1] || course.disciplina;
    document.getElementById('g-modal-total').innerText = total;
    document.getElementById('g-modal-circle').setAttribute('stroke-dasharray', `${total}, 100`);
    
    const circle = document.getElementById('g-modal-circle');
    
    // Lógica de cores para o círculo (SVG)
    // Remove classes antigas para garantir
    circle.classList.remove('text-inatel-blue', 'dark:text-blue-400', 'text-yellow-500', 'dark:text-yellow-400', 'text-red-500', 'dark:text-red-400');

    if(total >= 70) {
        circle.classList.add('text-inatel-blue', 'dark:text-blue-400');
    } else if(total >= 60) {
        circle.classList.add('text-yellow-500', 'dark:text-yellow-400');
    } else {
        circle.classList.add('text-red-500', 'dark:text-red-400');
    }

    document.getElementById('g-p1-val').innerText = n.p1;
    document.getElementById('g-p1-bar').style.width = `${n.p1}%`;
    
    document.getElementById('g-p2-val').innerText = n.p2;
    document.getElementById('g-p2-bar').style.width = `${n.p2}%`;

    document.getElementById('g-task-val').innerText = n.trabalhos;
    document.getElementById('g-task-bar').style.width = `${n.trabalhos}%`;

    document.getElementById('grades-modal').classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

function navigate(viewId) {
    ['home', 'aulas', 'notas'].forEach(v => {
        document.getElementById('view-' + v).classList.add('hidden');
        
        const navBtn = document.getElementById('nav-' + v);
        navBtn.classList.remove('active');
        
        // Remove as classes de cor ativa manualmente pois a classe .active no CSS cuida da cor base
        // mas precisamos resetar para o estado inativo (cinza)
        navBtn.classList.remove('text-inatel-blue', 'dark:text-blue-400');
        navBtn.classList.add('text-gray-400', 'dark:text-gray-500');
    });

    document.getElementById('view-' + viewId).classList.remove('hidden');
    const activeBtn = document.getElementById('nav-' + viewId);
    
    activeBtn.classList.add('active');
    activeBtn.classList.remove('text-gray-400', 'dark:text-gray-500');
    // A cor será aplicada pelo CSS .active, mas garantimos remoção das de inativo
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('-translate-x-full');
}