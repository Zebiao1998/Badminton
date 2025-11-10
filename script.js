let currentDate = new Date();
let selectedDate = null;
let currentMonth = new Date();
let dateData = {};
let editingPlayerId = null;
let selectedCell = null;

const timeSlots = ['19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00'];
const extendedTimeSlots = ['19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30'];
const courts = [1, 2, 3, 4, 5];
const priorityCourts = [2, 3, 4];

window.onload = function() {
    loadData();
    initCalendar();
    initEventListeners();
};

function loadData() {
    const savedData = localStorage.getItem('badminton_date_data');
    if (savedData) {
        dateData = JSON.parse(savedData);
    }
}

function saveData() {
    localStorage.setItem('badminton_date_data', JSON.stringify(dateData));
}

function getCurrentPlayers() {
    if (!selectedDate) return [];
    if (!dateData[selectedDate]) {
        dateData[selectedDate] = {players: [], schedules: {}};
    }
    return dateData[selectedDate].players;
}

function getCurrentSchedule() {
    if (!selectedDate) return {};
    if (!dateData[selectedDate]) {
        dateData[selectedDate] = {players: [], schedules: {}};
    }
    return dateData[selectedDate].schedules;
}

function setCurrentSchedule(schedule) {
    if (!selectedDate) return;
    if (!dateData[selectedDate]) {
        dateData[selectedDate] = {players: [], schedules: {}};
    }
    dateData[selectedDate].schedules = schedule;
}

function initCalendar() {
    updateCalendarDisplay();
}

function initEventListeners() {
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        updateCalendarDisplay();
    });
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        updateCalendarDisplay();
    });
    document.getElementById('addPlayerBtn').addEventListener('click', () => {
        editingPlayerId = null;
        document.getElementById('modalTitle').textContent = 'Add Player';
        document.getElementById('playerName').value = '';
        document.getElementById('playerLevel').value = 'low';
        document.getElementById('playerGender').value = 'male';
        document.getElementById('playerPayment').value = 'unpaid';
        openPlayerModal();
    });
    document.getElementById('clearAllPlayersBtn').addEventListener('click', clearAllPlayers);
    document.getElementById('startBtn').addEventListener('click', startAutoSchedule);
    document.getElementById('clearBtn').addEventListener('click', clearAllSchedules);
    document.getElementById('endTimeSelect').addEventListener('change', updateScheduleTable);
    const courtButtons = document.querySelectorAll('.court-btn');
    courtButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            courtButtons.forEach(b => b.classList.remove('selected'));
            e.target.classList.add('selected');
            assignCourtToCell(parseInt(e.target.dataset.court));
        });
    });
}

function clearAllPlayers() {
    if (confirm('Delete all players for this date? This will also clear all schedules.')) {
        if (dateData[selectedDate]) {
            dateData[selectedDate].players = [];
            dateData[selectedDate].schedules = {};
        }
        saveData();
        updatePlayerList();
    }
}

function updateCalendarDisplay() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('currentMonth').textContent = `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;
    const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    const prevLastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 0);
    const firstDayOfWeek = firstDay.getDay() || 7;
    const totalDays = lastDay.getDate();
    const prevMonthDays = prevLastDay.getDate();
    let html = '';
    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    weekDays.forEach(day => {
        html += `<div class="calendar-day-header">${day}</div>`;
    });
    for (let i = firstDayOfWeek - 1; i > 0; i--) {
        html += `<div class="calendar-day other-month">${prevMonthDays - i + 1}</div>`;
    }
    for (let day = 1; day <= totalDays; day++) {
        const dateStr = formatDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
        const hasSchedule = dateData[dateStr] && Object.keys(dateData[dateStr].schedules || {}).length > 0;
        const isSelected = selectedDate === dateStr;
        html += `<div class="calendar-day ${hasSchedule ? 'has-schedule' : ''} ${isSelected ? 'selected' : ''}" onclick="selectDate('${dateStr}')">${day}</div>`;
    }
    const remainingDays = 42 - (firstDayOfWeek - 1 + totalDays);
    for (let day = 1; day <= remainingDays; day++) {
        html += `<div class="calendar-day other-month">${day}</div>`;
    }
    document.getElementById('calendarGrid').innerHTML = html;
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function selectDate(dateStr) {
    selectedDate = dateStr;
    if (!dateData[selectedDate]) {
        dateData[selectedDate] = {players: [], schedules: {}};
    }
    updateCalendarDisplay();
    showPlayerPage();
}

function showCalendarPage() {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById('calendarPage').classList.add('active');
}

function showPlayerPage() {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById('playerPage').classList.add('active');
    document.getElementById('selectedDate').textContent = `Date: ${selectedDate}`;
    updatePlayerList();
}

function showSchedulePage() {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById('schedulePage').classList.add('active');
    updateScheduleTable();
    updatePlayerCount();
}

function goToSchedulePage() {
    if (!selectedDate) {
        alert('Please select a date first');
        return;
    }
    const players = getCurrentPlayers();
    if (players.length < 2) {
        alert('Need at least 2 players to create schedule');
        return;
    }
    showSchedulePage();
}

function updatePlayerList() {
    const container = document.getElementById('playerList');
    container.innerHTML = '';
    const players = getCurrentPlayers();
    players.forEach(player => {
        const levelText = {high: 'Advanced', medium: 'Intermediate', low: 'Beginner'}[player.level];
        const levelClass = {high: 'badge-high', medium: 'badge-medium', low: 'badge-low'}[player.level];
        const paymentText = player.payment === 'paid' ? 'Paid' : 'Unpaid';
        const paymentClass = player.payment === 'paid' ? 'badge-paid' : 'badge-unpaid';
        const genderText = player.gender === 'male' ? 'M' : 'F';
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-item';
        playerDiv.innerHTML = `
            <div class="player-name">${player.name}</div>
            <div class="player-info">
                <span class="info-badge ${levelClass}">${levelText}</span>
                <span class="info-badge">${genderText}</span>
                <span class="info-badge ${paymentClass}">${paymentText}</span>
            </div>
            <div class="player-actions">
                <button class="edit-btn" onclick="editPlayer('${player.id}')">Edit</button>
                <button class="delete-btn" onclick="deletePlayer('${player.id}')">Delete</button>
            </div>
        `;
        container.appendChild(playerDiv);
    });
}

function openPlayerModal() {
    document.getElementById('playerModal').classList.add('active');
}

function closePlayerModal() {
    document.getElementById('playerModal').classList.remove('active');
    editingPlayerId = null;
}

function savePlayer() {
    const name = document.getElementById('playerName').value.trim();
    const level = document.getElementById('playerLevel').value;
    const gender = document.getElementById('playerGender').value;
    const payment = document.getElementById('playerPayment').value;
    if (!name) {
        alert('Please enter a name');
        return;
    }
    const players = getCurrentPlayers();
    if (editingPlayerId) {
        const player = players.find(p => p.id === editingPlayerId);
        if (player) {
            player.name = name;
            player.level = level;
            player.gender = gender;
            player.payment = payment;
        }
    } else {
        const newPlayer = {
            id: Date.now().toString(),
            name: name,
            level: level,
            gender: gender,
            payment: payment
        };
        players.push(newPlayer);
    }
    saveData();
    updatePlayerList();
    closePlayerModal();
}

function editPlayer(playerId) {
    const players = getCurrentPlayers();
    const player = players.find(p => p.id === playerId);
    if (player) {
        editingPlayerId = playerId;
        document.getElementById('modalTitle').textContent = 'Edit Player';
        document.getElementById('playerName').value = player.name;
        document.getElementById('playerLevel').value = player.level;
        document.getElementById('playerGender').value = player.gender;
        document.getElementById('playerPayment').value = player.payment;
        openPlayerModal();
    }
}

function deletePlayer(playerId) {
    if (confirm('Delete this player? This will also clear their schedules.')) {
        const players = getCurrentPlayers();
        const index = players.findIndex(p => p.id === playerId);
        if (index !== -1) {
            players.splice(index, 1);
            const currentSchedule = getCurrentSchedule();
            Object.keys(currentSchedule).forEach(key => {
                if (key.startsWith(playerId + '-')) {
                    delete currentSchedule[key];
                }
                if (key.startsWith(playerId + '_locked-')) {
                    delete currentSchedule[key];
                }
            });
            saveData();
            updatePlayerList();
            updateScheduleTable();
        }
    }
}

function updateScheduleTable() {
    const endTime = document.getElementById('endTimeSelect').value;
    const slots = endTime === '21:30' ? extendedTimeSlots : timeSlots;
    const players = getCurrentPlayers();
    let headerHtml = '<th>Players</th>';
    slots.forEach(slot => {
        headerHtml += `<th>${slot}</th>`;
    });
    document.getElementById('scheduleHeader').innerHTML = headerHtml;
    const currentSchedule = getCurrentSchedule();
    let bodyHtml = '';
    players.forEach(player => {
        const paymentDot = player.payment === 'paid' ? '<span class="payment-dot"></span>' : '';
        bodyHtml += `<tr>
            <td><span class="player-name-cell">${player.name}${paymentDot}</span></td>`;
        slots.forEach(slot => {
            const cellKey = `${player.id}-${slot}`;
            const lockedKey = `${player.id}_locked-${slot}`;
            const court = currentSchedule[cellKey];
            const isLocked = currentSchedule[lockedKey];
            let cellClass = 'court-cell';
            let cellContent = '';
            if (court) {
                cellClass += ` assigned-${court}`;
                cellContent = court.toString();
            } else {
                cellContent = '-';
                cellClass += ' rest';
            }
            if (isLocked) {
                cellClass += ' locked';
            }
            bodyHtml += `<td class="${cellClass}" onclick="openCourtAssignment('${player.id}', '${slot}')">${cellContent}</td>`;
        });
        bodyHtml += '</tr>';
    });
    document.getElementById('scheduleBody').innerHTML = bodyHtml;
}

function updatePlayerCount() {
    const players = getCurrentPlayers();
    document.getElementById('playerCount').textContent = `${players.length} players`;
}

function openCourtAssignment(playerId, slot) {
    selectedCell = {playerId, slot};
    const currentSchedule = getCurrentSchedule();
    const cellKey = `${playerId}-${slot}`;
    const currentCourt = currentSchedule[cellKey];
    document.querySelectorAll('.court-btn').forEach(btn => {
        btn.classList.remove('selected');
        if (parseInt(btn.dataset.court) === currentCourt) {
            btn.classList.add('selected');
        }
    });
    document.getElementById('courtAssignModal').classList.add('active');
}

function closeCourtModal() {
    document.getElementById('courtAssignModal').classList.remove('active');
    selectedCell = null;
}

function assignCourtToCell(court) {
    if (!selectedCell) return;
    const {playerId, slot} = selectedCell;
    const currentSchedule = getCurrentSchedule();
    const cellKey = `${playerId}-${slot}`;
    const currentCourt = currentSchedule[cellKey];
    let courtCount = 0;
    Object.keys(currentSchedule).forEach(key => {
        if (key.includes(`-${slot}`) && !key.includes('_locked')) {
            const [pId] = key.split('-');
            if (currentSchedule[key] === court && pId !== playerId) {
                courtCount++;
            }
        }
    });
    if (courtCount >= 4) {
        alert(`Court ${court} is full (4 players maximum)`);
        return;
    }
    const lockedKey = `${playerId}_locked-${slot}`;
    currentSchedule[cellKey] = court;
    currentSchedule[lockedKey] = true;
    saveData();
    updateScheduleTable();
    closeCourtModal();
}

function clearCourtAssignment() {
    if (!selectedCell) return;
    const {playerId, slot} = selectedCell;
    const currentSchedule = getCurrentSchedule();
    const cellKey = `${playerId}-${slot}`;
    const lockedKey = `${playerId}_locked-${slot}`;
    delete currentSchedule[cellKey];
    delete currentSchedule[lockedKey];
    saveData();
    updateScheduleTable();
    closeCourtModal();
}

function autoAssignSingleCourt() {
    if (!selectedCell) return;
    const {playerId, slot} = selectedCell;
    const currentSchedule = getCurrentSchedule();
    const players = getCurrentPlayers();
    const courtOccupancy = {};
    courts.forEach(c => courtOccupancy[c] = []);
    Object.keys(currentSchedule).forEach(key => {
        if (key.includes(`-${slot}`) && !key.includes('_locked')) {
            const [pId] = key.split('-');
            const court = currentSchedule[key];
            if (court && !courtOccupancy[court].includes(pId)) {
                courtOccupancy[court].push(pId);
            }
        }
    });
    let selectedCourt = null;
    const player = players.find(p => p.id === playerId);
    if (!player) return;
    for (const court of priorityCourts) {
        const occupancy = courtOccupancy[court];
        if (occupancy.length < 4 && !occupancy.includes(playerId)) {
            const courtPlayers = occupancy.map(id => players.find(p => p.id === id));
            const maleCount = courtPlayers.filter(p => p && p.gender === 'male').length;
            const femaleCount = courtPlayers.filter(p => p && p.gender === 'female').length;
            if (player.gender === 'male' && maleCount < 2) {
                selectedCourt = court;
                break;
            } else if (player.gender === 'female' && femaleCount < 2) {
                selectedCourt = court;
                break;
            }
        }
    }
    if (!selectedCourt) {
        for (const court of courts) {
            const occupancy = courtOccupancy[court];
            if (occupancy.length < 4 && !occupancy.includes(playerId)) {
                selectedCourt = court;
                break;
            }
        }
    }
    if (selectedCourt) {
        const cellKey = `${playerId}-${slot}`;
        currentSchedule[cellKey] = selectedCourt;
        saveData();
        updateScheduleTable();
        closeCourtModal();
    } else {
        alert('No available court for this player in this slot');
    }
}

function startAutoSchedule() {
    const endTime = document.getElementById('endTimeSelect').value;
    const slots = endTime === '21:30' ? extendedTimeSlots : timeSlots;
    const players = getCurrentPlayers();
    const currentSchedule = getCurrentSchedule();
    const lockedCells = new Set();
    Object.keys(currentSchedule).forEach(key => {
        if (key.includes('_locked')) {
            const cellKey = key.replace('_locked', '');
            lockedCells.add(cellKey);
        }
    });
    Object.keys(currentSchedule).forEach(key => {
        if (!key.includes('_locked') && !lockedCells.has(key)) {
            delete currentSchedule[key];
        }
    });
    slots.forEach(slot => {
        autoFillPartialSlots(slot, players);
        autoAssignSlot(slot, players);
    });
    saveData();
    updateScheduleTable();
}

function autoFillPartialSlots(slot, allPlayers) {
    const currentSchedule = getCurrentSchedule();
    const courtOccupancy = {};
    courts.forEach(c => courtOccupancy[c] = []);
    Object.keys(currentSchedule).forEach(key => {
        if (key.includes(`-${slot}`) && !key.includes('_locked')) {
            const [playerId] = key.split('-');
            const court = currentSchedule[key];
            if (court && !courtOccupancy[court].includes(playerId)) {
                courtOccupancy[court].push(playerId);
            }
        }
    });
    courts.forEach(court => {
        const playersInCourt = courtOccupancy[court];
        if (playersInCourt.length > 0 && playersInCourt.length < 4) {
            const neededPlayers = 4 - playersInCourt.length;
            const availablePlayers = allPlayers.filter(p => {
                if (playersInCourt.includes(p.id)) return false;
                const cellKey = `${p.id}-${slot}`;
                const lockedKey = `${p.id}_locked-${slot}`;
                if (currentSchedule[cellKey] || currentSchedule[lockedKey]) return false;
                return true;
            });
            const playerStats = getPlayerStats(slot);
            availablePlayers.sort((a, b) => {
                const statsA = playerStats[a.id] || {totalRests: 0, playCount: 0, lastSlotWasRest: false};
                const statsB = playerStats[b.id] || {totalRests: 0, playCount: 0, lastSlotWasRest: false};
                if (statsA.lastSlotWasRest && !statsB.lastSlotWasRest) return -1;
                if (!statsA.lastSlotWasRest && statsB.lastSlotWasRest) return 1;
                if (statsA.playCount !== statsB.playCount) return statsA.playCount - statsB.playCount;
                return statsB.totalRests - statsA.totalRests;
            });
            const selectedPlayers = availablePlayers.slice(0, Math.min(neededPlayers, availablePlayers.length));
            selectedPlayers.forEach(player => {
                const cellKey = `${player.id}-${slot}`;
                currentSchedule[cellKey] = court;
            });
        }
    });
}

function autoAssignSlot(slot, allPlayers) {
    const currentSchedule = getCurrentSchedule();
    const playerStats = getPlayerStats(slot);
    const availablePlayers = allPlayers.filter(p => {
        const cellKey = `${p.id}-${slot}`;
        if (currentSchedule[cellKey]) return false;
        return true;
    });
    availablePlayers.sort((a, b) => {
        const statsA = playerStats[a.id] || {totalRests: 0, playCount: 0, lastSlotWasRest: false};
        const statsB = playerStats[b.id] || {totalRests: 0, playCount: 0, lastSlotWasRest: false};
        if (statsA.lastSlotWasRest && !statsB.lastSlotWasRest) return -1;
        if (!statsA.lastSlotWasRest && statsB.lastSlotWasRest) return 1;
        if (statsA.playCount !== statsB.playCount) return statsA.playCount - statsB.playCount;
        return statsB.totalRests - statsA.totalRests;
    });
    const usedCourts = getUsedCourts(slot);
    const availableCourts = courts.filter(c => !usedCourts.includes(c));
    const courtUsageStats = getCourtUsageStats();
    availableCourts.sort((a, b) => {
        return (courtUsageStats[a] || 0) - (courtUsageStats[b] || 0);
    });
    let games = [];
    const maxPlaying = Math.min(availableCourts.length * 4, availablePlayers.length);
    const fullDoubles = Math.floor(maxPlaying / 4);
    const remaining = maxPlaying % 4;
    if (fullDoubles > 0) {
        const doublesPlayers = availablePlayers.slice(0, fullDoubles * 4);
        games = createBalancedGames(doublesPlayers, fullDoubles);
    }
    if (remaining >= 2 && availableCourts.length > games.length) {
        const singlesPlayers = availablePlayers.slice(fullDoubles * 4, fullDoubles * 4 + 2);
        games.push(singlesPlayers);
    }
    games.forEach((game, index) => {
        if (index < availableCourts.length) {
            const court = availableCourts[index];
            game.forEach(player => {
                const cellKey = `${player.id}-${slot}`;
                currentSchedule[cellKey] = court;
            });
        }
    });
}

function getUsedCourts(slot) {
    const currentSchedule = getCurrentSchedule();
    const used = new Set();
    Object.keys(currentSchedule).forEach(key => {
        if (key.includes(`-${slot}`) && !key.includes('_locked')) {
            const court = currentSchedule[key];
            if (court) used.add(court);
        }
    });
    return Array.from(used);
}

function getCourtUsageStats() {
    const currentSchedule = getCurrentSchedule();
    const stats = {};
    courts.forEach(c => stats[c] = 0);
    const endTime = document.getElementById('endTimeSelect').value;
    const slots = endTime === '21:30' ? extendedTimeSlots : timeSlots;
    slots.forEach(slot => {
        const usedInSlot = {};
        Object.keys(currentSchedule).forEach(key => {
            if (key.includes(`-${slot}`) && !key.includes('_locked')) {
                const court = currentSchedule[key];
                if (court && !usedInSlot[court]) {
                    usedInSlot[court] = true;
                    stats[court]++;
                }
            }
        });
    });
    return stats;
}

function createBalancedGames(allPlayers, maxGames) {
    const games = [];
    const usedPlayers = new Set();
    const shuffled = [...allPlayers].sort(() => Math.random() - 0.5);
    const males = shuffled.filter(p => p.gender === 'male' && !usedPlayers.has(p.id));
    const females = shuffled.filter(p => p.gender === 'female' && !usedPlayers.has(p.id));
    while (males.length >= 2 && females.length >= 2 && games.length < maxGames) {
        const game = [];
        const availableMales = males.filter(p => !usedPlayers.has(p.id));
        const availableFemales = females.filter(p => !usedPlayers.has(p.id));
        if (availableMales.length >= 2 && availableFemales.length >= 2) {
            const selectedMales = selectBalancedPair(availableMales);
            const selectedFemales = selectBalancedPair(availableFemales);
            game.push(...selectedMales, ...selectedFemales);
            game.forEach(p => usedPlayers.add(p.id));
            games.push(game);
        } else {
            break;
        }
    }
    const remaining = shuffled.filter(p => !usedPlayers.has(p.id));
    while (remaining.length >= 4 && games.length < maxGames) {
        const game = remaining.splice(0, 4);
        game.forEach(p => usedPlayers.add(p.id));
        games.push(game);
    }
    return games;
}

function selectBalancedPair(players) {
    if (players.length < 2) return players;
    const byLevel = {high: players.filter(p => p.level === 'high'), medium: players.filter(p => p.level === 'medium'), low: players.filter(p => p.level === 'low')};
    const pair = [];
    if (byLevel.high.length > 0 && byLevel.low.length > 0) {
        pair.push(byLevel.high[0], byLevel.low[0]);
    } else if (byLevel.high.length > 0 && byLevel.medium.length > 0) {
        pair.push(byLevel.high[0], byLevel.medium[0]);
    } else if (byLevel.medium.length > 0 && byLevel.low.length > 0) {
        pair.push(byLevel.medium[0], byLevel.low[0]);
    } else if (byLevel.medium.length >= 2) {
        pair.push(byLevel.medium[0], byLevel.medium[1]);
    } else {
        pair.push(players[0], players[1]);
    }
    return pair;
}

function clearAllSchedules() {
    if (confirm('Clear all schedules for this date?')) {
        if (dateData[selectedDate]) {
            dateData[selectedDate].schedules = {};
        }
        saveData();
        updateScheduleTable();
    }
}

function getPlayerStats(currentSlot) {
    const players = getCurrentPlayers();
    const currentSchedule = getCurrentSchedule();
    const stats = {};
    const endTime = document.getElementById('endTimeSelect').value;
    const slots = endTime === '21:30' ? extendedTimeSlots : timeSlots;
    players.forEach(player => {
        stats[player.id] = {playCount: 0, totalRests: 0, consecutiveRests: 0, lastSlotWasRest: false};
    });
    const currentIndex = slots.indexOf(currentSlot);
    for (let i = 0; i < currentIndex; i++) {
        const slot = slots[i];
        players.forEach(player => {
            const cellKey = `${player.id}-${slot}`;
            if (currentSchedule[cellKey]) {
                stats[player.id].playCount++;
                stats[player.id].consecutiveRests = 0;
                stats[player.id].lastSlotWasRest = false;
            } else {
                stats[player.id].totalRests++;
                stats[player.id].consecutiveRests++;
                stats[player.id].lastSlotWasRest = true;
            }
        });
    }
    return stats;
}
