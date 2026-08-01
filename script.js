// ============================================
// ИНИЦИАЛИЗАЦИЯ TELEGRAM WEBAPP
// ============================================

// Получаем объект Telegram WebApp
const tg = window.Telegram.WebApp;

// Расширяем WebApp на весь экран
tg.expand();

// Получаем данные пользователя
const user = tg.initDataUnsafe?.user || null;

console.log('🍐 Pear Clicker WebApp');
console.log('👤 Пользователь:', user);

// ============================================
// КОНСТАНТЫ
// ============================================

// Токен бота для связи с API
const BOT_TOKEN = '8888187728:AAHO6IkOTAbaRx3hAGCuyP_Bl1DPPj1a_EY';

// API URL для запросов к боту
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

// ============================================
// СОСТОЯНИЕ ИГРЫ
// ============================================

let state = {
    userId: user?.id || 0,
    username: user?.username || 'Игрок',
    balance: 0,
    level: 1,
    clickPower: 1,
    xp: 0,
    xpToNext: 100,
    streak: 0,
    totalClicks: 0,
    boosts: {
        multi_click: 0,
        auto_clicker: 0,
        click_bonus: 0,
    },
    nftInventory: [],
    lastDaily: null,
};

// ============================================
// DOM ЭЛЕМЕНТЫ
// ============================================

const $ = (id) => document.getElementById(id);

const elements = {
    username: $('usernameDisplay'),
    userId: $('userIdDisplay'),
    balance: $('balanceDisplay'),
    level: $('levelDisplay'),
    power: $('powerDisplay'),
    nftCount: $('nftCountDisplay'),
    xpFill: $('xpFill'),
    xpText: $('xpText'),
    clickPower: $('clickPowerDisplay'),
    streak: $('streakDisplay'),
    totalClicks: $('totalClicksDisplay'),
    clickArea: $('clickArea'),
    toast: $('toast'),
    coinContainer: $('coinContainer'),
};

// ============================================
// ЗАГРУЗКА ДАННЫХ ИЗ localStorage
// ============================================

function loadState() {
    try {
        const saved = localStorage.getItem(`pear_clicker_${state.userId}`);
        if (saved) {
            const parsed = JSON.parse(saved);
            state = { ...state, ...parsed };
        }
    } catch (error) {
        console.error('Ошибка загрузки:', error);
    }
}

function saveState() {
    try {
        localStorage.setItem(`pear_clicker_${state.userId}`, JSON.stringify(state));
    } catch (error) {
        console.error('Ошибка сохранения:', error);
    }
}

// ============================================
// ОБНОВЛЕНИЕ UI
// ============================================

function updateUI() {
    // Шапка
    elements.username.textContent = state.username;
    elements.userId.textContent = `ID: ${state.userId}`;
    elements.balance.textContent = formatNumber(state.balance);
    elements.level.textContent = `Ур. ${state.level}`;
    elements.power.textContent = state.clickPower;
    elements.nftCount.textContent = state.nftInventory.length;
    
    // XP
    const xpPercent = Math.min((state.xp / state.xpToNext) * 100, 100);
    elements.xpFill.style.width = xpPercent + '%';
    elements.xpText.textContent = `${formatNumber(state.xp)} / ${formatNumber(state.xpToNext)} XP`;
    
    // Клик
    elements.clickPower.textContent = state.clickPower;
    elements.streak.textContent = state.streak;
    elements.totalClicks.textContent = formatNumber(state.totalClicks);
    
    // Профиль
    $('profileName').textContent = state.username;
    $('profileId').textContent = state.userId;
    $('profileBalance').textContent = formatNumber(state.balance);
    $('profileLevel').textContent = state.level;
    $('profilePower').textContent = state.clickPower;
    $('profileNFT').textContent = state.nftInventory.length;
    $('profileClicks').textContent = formatNumber(state.totalClicks);
    $('profileStreak').textContent = state.streak;
    
    // Магазин
    updateShopPrices();
}

function formatNumber(num) {
    if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + 'B';
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
    if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
    return num.toString();
}

function updateShopPrices() {
    const multi = state.boosts.multi_click || 0;
    const auto = state.boosts.auto_clicker || 0;
    const bonus = state.boosts.click_bonus || 0;
    
    $('multiLevel').textContent = multi;
    $('autoLevel').textContent = auto;
    $('bonusLevel').textContent = bonus;
    
    $('multiPrice').textContent = (50 * Math.pow(2, multi)) + '💰';
    $('autoPrice').textContent = (100 * Math.pow(2, auto)) + '💰';
    $('bonusPrice').textContent = (75 * Math.pow(2, bonus)) + '💰';
}

// ============================================
// УВЕДОМЛЕНИЯ
// ============================================

let toastTimeout;

function showToast(message, type = 'info') {
    const toast = elements.toast;
    toast.textContent = message;
    toast.className = `toast ${type}`;
    clearTimeout(toastTimeout);
    setTimeout(() => toast.classList.add('show'), 10);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ============================================
// КЛИК
// ============================================

function handleClick(e) {
    // Ripple эффект
    createRipple(e);
    
    // Расчёт награды
    const earned = state.clickPower;
    state.balance += earned;
    state.totalClicks += 1;
    state.streak += 1;
    state.xp += earned;
    
    // Проверка уровня
    if (state.xp >= state.xpToNext) {
        state.level += 1;
        state.xp = 0;
        state.xpToNext = Math.floor(100 * Math.pow(state.level, 1.5));
        state.clickPower += 1;
        showToast(`🎉 УРОВЕНЬ ${state.level}! 💪 +1 к силе!`, 'success');
        
        // Вибрация на телефоне
        if (navigator.vibrate) navigator.vibrate(50);
    }
    
    // Анимация монет
    createCoinAnimation(e);
    
    saveState();
    updateUI();
}

function createRipple(e) {
    const area = elements.clickArea;
    const rect = area.getBoundingClientRect();
    const ripple = document.createElement('div');
    const size = Math.max(rect.width, rect.height);
    
    ripple.style.cssText = `
        position: fixed;
        border-radius: 50%;
        background: rgba(255,255,255,0.3);
        width: ${size}px;
        height: ${size}px;
        left: ${e.clientX - size/2}px;
        top: ${e.clientY - size/2}px;
        pointer-events: none;
        z-index: 999;
        animation: rippleAnim 0.6s ease-out forwards;
    `;
    
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
}

function createCoinAnimation(e) {
    const coin = document.createElement('div');
    coin.className = 'coin-animation coin-fly';
    coin.textContent = `+${state.clickPower}`;
    coin.style.left = (e.clientX - 20) + 'px';
    coin.style.top = (e.clientY - 20) + 'px';
    document.body.appendChild(coin);
    setTimeout(() => coin.remove(), 800);
}

// ============================================
// МАГАЗИН
// ============================================

function buyBoost(type) {
    const prices = {
        multi_click: 50 * Math.pow(2, state.boosts.multi_click || 0),
        auto_clicker: 100 * Math.pow(2, state.boosts.auto_clicker || 0),
        click_bonus: 75 * Math.pow(2, state.boosts.click_bonus || 0),
    };
    
    const price = prices[type];
    
    if (state.balance < price) {
        showToast(`❌ Не хватает! Нужно ${price}💰`, 'error');
        return;
    }
    
    state.balance -= price;
    state.boosts[type] = (state.boosts[type] || 0) + 1;
    
    // Эффекты
    if (type === 'multi_click') {
        state.clickPower = Math.floor(state.clickPower * 1.5);
    } else if (type === 'click_bonus') {
        state.clickPower = Math.floor(state.clickPower * 1.1);
    }
    
    const names = {
        multi_click: 'Мультиклик',
        auto_clicker: 'Автокликер',
        click_bonus: 'Бонус клика',
    };
    
    showToast(`✅ ${names[type]} куплен!`, 'success');
    if (navigator.vibrate) navigator.vibrate(30);
    saveState();
    updateUI();
}

// ============================================
// NFT
// ============================================

const NFT_DATA = [
    { id: '1', name: 'Дракон', emoji: '🐉', rarity: 'legendary', price: 5000 },
    { id: '2', name: 'Кристалл', emoji: '💎', rarity: 'rare', price: 3000 },
    { id: '3', name: 'Корона', emoji: '👑', rarity: 'mythic', price: 10000 },
];

function renderNFTs() {
    const grid = $('nftGrid');
    
    grid.innerHTML = NFT_DATA.map(nft => {
        const owned = state.nftInventory.includes(nft.id);
        return `
            <div class="nft-card ${owned ? 'owned' : ''}">
                <span class="nft-emoji">${nft.emoji}</span>
                <div class="nft-name">${nft.name}</div>
                <span class="nft-rarity ${nft.rarity}">${nft.rarity}</span>
                <div class="nft-status">${owned ? '✅ Владелец' : `${nft.price}💰`}</div>
                ${!owned ? `<button class="btn-buy" onclick="buyNFT('${nft.id}')">Купить</button>` : ''}
            </div>
        `;
    }).join('');
}

function buyNFT(id) {
    const nft = NFT_DATA.find(n => n.id === id);
    if (!nft) return;
    
    if (state.balance < nft.price) {
        showToast(`❌ Нужно ${nft.price}💰`, 'error');
        return;
    }
    
    state.balance -= nft.price;
    state.nftInventory.push(id);
    showToast(`✅ ${nft.name} куплен!`, 'success');
    if (navigator.vibrate) navigator.vibrate(30);
    saveState();
    updateUI();
    renderNFTs();
}

// ============================================
// ЕЖЕДНЕВНЫЙ БОНУС
// ============================================

function getDailyBonus() {
    const now = Date.now();
    
    if (state.lastDaily) {
        const diff = now - state.lastDaily;
        if (diff < 24 * 60 * 60 * 1000) {
            const hours = Math.ceil((24 * 60 * 60 * 1000 - diff) / (60 * 60 * 1000));
            showToast(`⏳ Жди ${hours}ч для бонуса`, 'info');
            return;
        }
    }
    
    const bonus = 100 + state.level * 10;
    state.balance += bonus;
    state.lastDaily = now;
    showToast(`🎁 +${bonus} монет!`, 'success');
    if (navigator.vibrate) navigator.vibrate(50);
    saveState();
    updateUI();
}

// ============================================
// ПРОМОКОД
// ============================================

function applyPromoCode() {
    const code = prompt('🎫 Введите промокод:');
    if (!code) return;
    
    // Эмуляция промокода
    if (code.toUpperCase() === 'PEAR2024' || code.toUpperCase() === 'PEAR500') {
        const bonus = code.toUpperCase() === 'PEAR2024' ? 500 : 1000;
        state.balance += bonus;
        showToast(`✅ Промокод активирован! +${bonus}💰`, 'success');
        if (navigator.vibrate) navigator.vibrate(50);
        saveState();
        updateUI();
    } else {
        showToast('❌ Неверный промокод', 'error');
    }
}

// ============================================
// СИНХРОНИЗАЦИЯ С БОТОМ
// ============================================

async function syncWithBot() {
    showToast('🔄 Синхронизация...', 'info');
    
    try {
        // Отправляем данные в бот
        const response = await fetch(`${API_URL}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: state.userId,
                text: `📊 <b>Синхронизация WebApp</b>\n\n` +
                      `💰 Баланс: ${state.balance}\n` +
                      `📈 Уровень: ${state.level}\n` +
                      `💪 Сила: ${state.clickPower}\n` +
                      `📦 NFT: ${state.nftInventory.length}`,
                parse_mode: 'HTML',
            }),
        });
        
        if (response.ok) {
            showToast('✅ Синхронизация выполнена!', 'success');
        } else {
            showToast('⚠️ Ошибка синхронизации', 'error');
        }
    } catch (error) {
        console.error('Ошибка синхронизации:', error);
        showToast('⚠️ Ошибка соединения', 'error');
    }
}

// ============================================
// ЗАКРЫТИЕ WEBAPP
// ============================================

function closeWebApp() {
    tg.close();
}

// ============================================
// ВКЛАДКИ
// ============================================

document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', function() {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        
        const tabId = this.dataset.tab;
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        document.getElementById(`panel-${tabId}`).classList.add('active');
        
        if (tabId === 'nft') renderNFTs();
    });
});

// ============================================
// ОБРАБОТЧИКИ СОБЫТИЙ ДЛЯ КЛИКА
// ============================================

const clickArea = elements.clickArea;

clickArea.addEventListener('click', handleClick);

// Поддержка тач-событий
clickArea.addEventListener('touchstart', function(e) {
    e.preventDefault();
    const touch = e.touches[0];
    handleClick({ clientX: touch.clientX, clientY: touch.clientY });
});

// ============================================
// АВТОКЛИКЕР
// ============================================

setInterval(() => {
    if (state.boosts.auto_clicker > 0) {
        const autoPower = Math.floor(state.clickPower * state.boosts.auto_clicker * 0.3);
        state.balance += autoPower;
        state.totalClicks += state.boosts.auto_clicker;
        saveState();
        updateUI();
    }
}, 1000);

// ============================================
// ЗАПУСК
// ============================================

// Загружаем данные
loadState();

// Обновляем UI
updateUI();

// Рендерим NFT при загрузке
renderNFTs();

// Устанавливаем главный цвет Telegram
tg.setHeaderColor('#0a0a1a');
tg.setBackgroundColor('#0a0a1a');

console.log('🍐 Pear Clicker WebApp запущен!');
console.log('👤 Пользователь:', state.username);
console.log('💰 Баланс:', state.balance);
console.log('📈 Уровень:', state.level);

// ============================================
// ДОБАВЛЯЕМ СТИЛЬ ДЛЯ RIPPLE
// ============================================

const style = document.createElement('style');
style.textContent = `
    @keyframes rippleAnim {
        to { transform: scale(4); opacity: 0; }
    }
`;
document.head.appendChild(style);