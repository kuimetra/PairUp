const startNewGame = document.getElementById('startNewGame');
const slider = document.getElementById('difficultyRange');
const menu = document.querySelector('.menu');
const maxAmountOfCards = 18;
let firstCard, secondCard, amountOfCards = 6, cardCounter = 0, turnsCounter = 0;
let isLockedForTurning = false;
let timerInterval, start, flipBackTimeout;
let currentCols = 1;

function changeMenuVisibility(t) {
    t.classList.toggle('change');
    menu.classList.toggle('show_menu');
}

const preloadedImages = [];

function preloadImages() {
    const sources = ['img/front_side.jpg', ...range(1, maxAmountOfCards).map(n => `img/${n}.jpg`)];
    sources.forEach(src => {
        const img = new Image();
        img.src = src;
        img.decode().catch(() => {
        });
        preloadedImages.push(img);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    preloadImages();
    loadCards();
});

startNewGame.addEventListener('click', loadCards);

slider.oninput = function () {
    amountOfCards = +this.value;
    loadCards();
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

function range(start, end) {
    return Array(end - start + 1).fill().map((_, ind) => start + ind);
}

function loadCards() {
    if (timerInterval) {
        stopTimer();
    }
    clearTimeout(flipBackTimeout);
    resetCards();
    setDefaultValues();
    const cardRange = range(1, maxAmountOfCards);
    shuffleArray(cardRange);
    const firstPartOfDeck = cardRange.slice(0, amountOfCards);
    const secondPartOfDeck = firstPartOfDeck.slice();
    const deck = firstPartOfDeck.concat(secondPartOfDeck);
    shuffleArray(deck);
    let html = '';
    deck.forEach(card => {
        html += `
            <div class="memory_card" tabindex="0" role="button" aria-label="Card">
                <div class="memory_card_front">
                    <img src="img/front_side.jpg" alt="Front side" width="450" height="600" decoding="sync">
                </div>
                <div class="memory_card_back">
                    <img src="img/${card}.jpg" alt="Back side" width="450" height="600" decoding="sync">
                </div>
            </div>
        `;
    });
    document.querySelector('.memory_cards').innerHTML = html;
    const memoryCards = document.querySelectorAll('.memory_card');
    memoryCards.forEach(card => {
        card.addEventListener('click', flipToFront);
    });
    arrangeCards();
    staggerDeal(memoryCards);
}

function staggerDeal(cards) {
    const step = Math.min(50, 700 / cards.length);
    cards.forEach((card, i) => {
        card.style.animationDelay = `${Math.round(i * step)}ms`;
    });
}

function arrangeCards() {
    const container = document.querySelector('.memory_cards');
    const sampleCard = container.querySelector('.memory_card');
    if (!sampleCard) return;

    const n = container.children.length;
    const cardW = sampleCard.offsetWidth;
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    const availW = document.getElementById('main').clientWidth;

    const fitCols = Math.floor((availW + gap) / (cardW + gap));
    const limit = Math.max(1, Math.min(fitCols, Math.ceil(n / 2)));

    let cols = limit, fewestEmpty = Infinity;
    for (let c = limit; c >= Math.max(1, limit - 2); c--) {
        const empty = Math.ceil(n / c) * c - n;
        if (empty < fewestEmpty) {
            fewestEmpty = empty;
            cols = c;
        }
    }

    currentCols = cols;
    container.style.maxWidth = `${cols * cardW + (cols - 1) * gap}px`;
}

let resizeFrame;
window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(arrangeCards);
});

const flipToFront = e => {
    if (!timerInterval) {
        startTimer();
    }
    if (!isLockedForTurning) {
        const targetCard = e.currentTarget;
        if (targetCard !== firstCard) {
            targetCard.classList.add('is_flipped');
            if (firstCard === undefined) {
                firstCard = targetCard;
            } else if (secondCard === undefined) {
                secondCard = targetCard;
                checkMatch();
            }
        }
    }
}

function getImgSrc(card) {
    return card.getElementsByTagName('img')[1].getAttribute('src').replace(/(\D+)/g, '');
}

const checkMatch = () => {
    let src1 = getImgSrc(firstCard), src2 = getImgSrc(secondCard);
    src1 === src2 ? removeClickEventListener() : flipToBack();
    turnsCounter++;
    document.getElementById('turns').innerHTML = turnsCounter;
}

const removeClickEventListener = () => {
    firstCard.removeEventListener('click', flipToFront);
    secondCard.removeEventListener('click', flipToFront);
    firstCard.classList.add('is_matched');
    secondCard.classList.add('is_matched');
    cardCounter++;
    if (cardCounter === amountOfCards) {
        stopTimer();
    }
    resetCards();
}

const flipToBack = () => {
    isLockedForTurning = true;
    flipBackTimeout = setTimeout(() => {
        firstCard.classList.remove('is_flipped');
        secondCard.classList.remove('is_flipped');
        resetCards();
    }, 1000);
}

const resetCards = () => {
    firstCard = secondCard = undefined;
    isLockedForTurning = false;
}

function format(milliseconds, scale, modulo) {
    milliseconds = Math.floor(milliseconds / scale) % modulo;
    return milliseconds.toString().padStart(2, 0);
}

const startTimer = () => {
    start = Date.now();
    timerInterval = setInterval(updateTime, 1000);
}

function updateTime() {
    const milliseconds = Date.now() - start;
    document.getElementById('time').innerHTML =
        `${format(milliseconds, 60000, 60)}:${format(milliseconds, 1000, 60)}`;
}

function stopTimer() {
    clearInterval(timerInterval);
    updateTime();
}

function setDefaultValues() {
    document.getElementById('turns').innerHTML = '0';
    document.getElementById('time').innerHTML = '00:00';
    cardCounter = turnsCounter = 0;
    timerInterval = undefined;
}

// ---- keyboard shortcuts ----

function changeDifficulty(step) {
    const value = Math.min(+slider.max, Math.max(+slider.min, +slider.value + step * +slider.step));
    if (value === +slider.value) return;
    slider.value = value;
    amountOfCards = value;
    loadCards();
}

function moveFocus(dx, dy) {
    const cards = [...document.querySelectorAll('.memory_card')];
    const current = cards.indexOf(document.activeElement);
    if (current === -1) {
        cards[0]?.focus();
        return;
    }
    const next = current + dx + dy * currentCols;
    if (next >= 0 && next < cards.length) {
        cards[next].focus();
    }
}

document.addEventListener('keydown', e => {
    document.body.classList.add('has_keyboard');
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Let the slider keep its own arrow-key behaviour.
    if (e.target === slider && e.key.startsWith('Arrow')) return;

    const card = e.target.closest?.('.memory_card');
    switch (e.key) {
        case 'n':
        case 'N':
            loadCards();
            break;
        case '+':
        case '=':
            changeDifficulty(1);
            break;
        case '-':
        case '_':
            changeDifficulty(-1);
            break;
        case 'm':
        case 'M':
            changeMenuVisibility(document.getElementById('menu_logo'));
            break;
        case 'ArrowLeft':
            moveFocus(-1, 0);
            break;
        case 'ArrowRight':
            moveFocus(1, 0);
            break;
        case 'ArrowUp':
            moveFocus(0, -1);
            break;
        case 'ArrowDown':
            moveFocus(0, 1);
            break;
        case 'Enter':
        case ' ':
            if (!card) return;
            if (!card.classList.contains('is_matched')) {
                flipToFront({currentTarget: card});
            }
            break;
        default:
            return;
    }
    e.preventDefault();
    pressKeyHint(e.key);
});

const keyAliases = {'=': '+', '_': '-', ' ': 'Enter'};
const pressTimers = new Map();

function pressKeyHint(key) {
    const name = keyAliases[key] || (key.length === 1 ? key.toLowerCase() : key);
    const hint = document.querySelector(`.shortcuts kbd[data-key="${name}"]`);
    if (!hint) return;
    hint.classList.add('pressed');
    clearTimeout(pressTimers.get(hint));
    pressTimers.set(hint, setTimeout(() => hint.classList.remove('pressed'), 200));
}
