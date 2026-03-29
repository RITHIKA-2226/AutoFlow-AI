// Elements and State
const taskInput = document.getElementById('taskInput');
const submitBtn = document.getElementById('submitBtn');
const simulateBtn = document.getElementById('simulateBtn');
const extractorOutput = document.getElementById('extractorOutput');
const taskList = document.getElementById('taskList');
const emptyTasks = document.getElementById('emptyTasks');
const alertList = document.getElementById('alertList');
const decisionList = document.getElementById('decisionList');
const auditList = document.getElementById('auditList');
const emptyAudit = document.getElementById('emptyAudit');

let tasks = [];
let auditLogs = [];
let alerts = [];
let decisions = [];

const STATUS = {
    PENDING: 'Pending',
    DELAYED: 'Delayed',
    REASSIGNED: 'Reassigned',
    COMPLETED: 'Completed'
};

// Extractor Logic
function extractTaskDetails(text) {
    let name = "Unknown Task";
    let owner = "Unassigned";
    let deadline = "No Deadline provided";

    const lines = text.split('\n');
    lines.forEach(line => {
        const p = line.toLowerCase();
        if (p.includes('task:')) {
            name = line.substring(p.indexOf('task:') + 5).trim() || name;
        } else if (p.includes('owner:')) {
            owner = line.substring(p.indexOf('owner:') + 6).trim() || owner;
        } else if (p.includes('deadline:')) {
            deadline = line.substring(p.indexOf('deadline:') + 9).trim() || deadline;
        }
    });

    if (name === "Unknown Task" && text.trim().length > 0 && !text.toLowerCase().includes('task:')) {
        name = lines[0].substring(0, 40) + (lines[0].length > 40 ? "..." : "");
    }

    return { id: Date.now().toString(), name, owner, deadline, status: STATUS.PENDING };
}

// System Time
function getTimestamp() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); 
}

// Log System (Audit Agent)
function addLog(action, details, colorCode) {
    emptyAudit.style.display = 'none';
    const log = {
        time: getTimestamp(),
        message: `<strong>${action}:</strong> ${details}`,
        color: colorCode
    };
    auditLogs.unshift(log); // newest first
    
    const li = document.createElement('li');
    li.innerHTML = `
        <span class="timeline-time">${log.time}</span>
        <div class="timeline-content" style="border-left: 3px solid var(--${log.color || 'white'})">
            ${log.message}
        </div>
    `;
    
    // Custom logic to color the timeline dot
    const uniqueClass = 'dot-' + Date.now() + Math.floor(Math.random()*1000);
    li.className = uniqueClass;
    
    const styleRule = `.${uniqueClass}::before { border-color: var(--${log.color || 'white'}) !important; }\n`;
    let dynamicStyleTag = document.getElementById('dynamic-timeline-styles');
    if (!dynamicStyleTag) {
        dynamicStyleTag = document.createElement('style');
        dynamicStyleTag.id = 'dynamic-timeline-styles';
        document.head.appendChild(dynamicStyleTag);
    }
    dynamicStyleTag.appendChild(document.createTextNode(styleRule));

    auditList.prepend(li);
}

function renderTasks() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
        emptyTasks.style.display = 'block';
        return;
    }
    emptyTasks.style.display = 'none';
    
    tasks.forEach(task => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${task.name}</strong></td>
            <td>${task.owner}</td>
            <td>${task.deadline}</td>
            <td><span class="status-badge status-${task.status}">${task.status}</span></td>
        `;
        taskList.appendChild(tr);
    });
}

function renderAlerts(msg) {
    if (alerts.length === 1) {
        alertList.innerHTML = ''; // clear placeholder
        alertList.classList.remove('empty');
    }
    const li = document.createElement('li');
    li.className = 'alert-item';
    li.textContent = msg;
    alertList.prepend(li);
}

function renderDecisions(msg) {
    if (decisions.length === 1) {
        decisionList.innerHTML = ''; // clear placeholder
        decisionList.classList.remove('empty');
    }
    const li = document.createElement('li');
    li.className = 'decision-item';
    li.textContent = msg;
    decisionList.prepend(li);
}

// Flows
submitBtn.addEventListener('click', () => {
    const text = taskInput.value.trim();
    if (!text) {
        alert("Please enter a task description first.");
        return;
    }

    // Extractor Agent Output
    const taskData = extractTaskDetails(text);
    extractorOutput.innerHTML = `
        <div style="margin-bottom: 8px;"><strong>Task Name:</strong> <span class="extracted-value">${taskData.name}</span></div>
        <div style="margin-bottom: 8px;"><strong>Owner:</strong> <span class="extracted-value">${taskData.owner}</span></div>
        <div style="margin-bottom: 8px;"><strong>Deadline:</strong> <span class="extracted-value">${taskData.deadline}</span></div>
    `;

    // Task Manager Add
    tasks.push(taskData);
    renderTasks();
    taskInput.value = '';

    // Audit Logging matching new requirements exactly
    addLog('Task created', `"${taskData.name}" added to system`, 'success');
    addLog('Assigned to owner', `${taskData.owner} is responsible`, 'primary');
});

simulateBtn.addEventListener('click', () => {
    const pendingTasks = tasks.filter(t => t.status === STATUS.PENDING);
    
    if (pendingTasks.length === 0) {
        if(tasks.length > 0) alert("All current tasks have been processed. Add new tasks to test delays.");
        else alert("No tasks available to delay. Please submit a task.");
        return;
    }

    pendingTasks.forEach(task => {
        // Step 1: Monitor Agent Action
        task.status = STATUS.DELAYED;
        
        const alertMsg = `⚠ Monitor Agent: Task delayed ("${task.name}")`;
        alerts.unshift(alertMsg);
        renderAlerts(alertMsg);
        
        addLog('Monitor Agent detected delay', `For task: "${task.name}"`, 'warning');
        renderTasks();

        // Step 2: Reminder Sent
        setTimeout(() => {
            const currentOwner = task.owner;
            addLog('Reminder sent', `Decision Agent sent a reminder to ${currentOwner}`, 'warning');

            // Step 3: Reassign Decision (Self-Healing)
            setTimeout(() => {
                const oldOwner = task.owner;
                
                // Self-Healing Process
                task.owner = "Priya";
                task.status = STATUS.REASSIGNED;
                
                const decisionMsg = `🔴 Decision Agent took autonomous action: Task reassigned to Priya (was ${oldOwner})`;
                decisions.unshift(decisionMsg);
                renderDecisions(decisionMsg);
                
                addLog('Decision Agent reassigned task', `Moved from ${oldOwner} to Priya`, 'danger');
                renderTasks();

            }, 2000); // Trigger 2s after reminder to clearly demonstrate the interval
        }, 1500); // Trigger 1.5s after delay detected
    });
});
