// ===== Board Game Design Framework App =====

// State
const state = {
    currentStep: 1,
    totalSteps: 4,
    maxFunElements: 2,
    data: {
        concept: {
            who: '',
            feeling: '',
            action: '',
            goal: '',
            obstacle: ''
        },
        structure: {
            turnOrder: null,
            challenge: null,
            winning: null,
            endGame: null
        },
        funElements: [],
        components: [],
        notes: ''
    }
};

// Load from localStorage
function loadState() {
    const saved = localStorage.getItem('boardGameDesign');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            Object.assign(state.data, parsed);
            restoreUI();
        } catch (e) {
            console.error('Failed to load saved state:', e);
        }
    }
}

// Save to localStorage
function saveState() {
    localStorage.setItem('boardGameDesign', JSON.stringify(state.data));
}

// Restore UI from state
function restoreUI() {
    // Concept fields
    Object.entries(state.data.concept).forEach(([key, value]) => {
        const el = document.querySelector(`[data-save="concept.${key}"]`);
        if (el) el.value = value;
    });

    // Structure radio buttons
    Object.entries(state.data.structure).forEach(([key, value]) => {
        if (value) {
            const el = document.querySelector(`[data-save="structure.${key}"][data-value="${value}"]`);
            if (el) {
                const input = el.querySelector('input');
                if (input) input.checked = true;
            }
        }
    });

    // Fun elements
    state.data.funElements.forEach(value => {
        const input = document.querySelector(`input[name="funElements"][value="${value}"]`);
        if (input) input.checked = true;
    });
    updateFunCounter();

    // Components
    if (state.data.components.length > 0) {
        const list = document.querySelector('.component-list');
        list.innerHTML = '';
        state.data.components.forEach((comp, index) => {
            addComponentRow(comp.name, comp.qty);
        });
    }

    // Notes
    const notesEl = document.getElementById('notes');
    if (notesEl && state.data.notes) {
        notesEl.value = state.data.notes;
    }
}

// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    initNavigation();
    initInputHandlers();
    initFunElements();
    initFunDetails();
    initStructureDetails();
    initComponents();
    initExport();
    initReset();
});

// ===== Navigation =====
function initNavigation() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const progressSteps = document.querySelectorAll('.progress-step');

    prevBtn.addEventListener('click', () => goToStep(state.currentStep - 1));
    nextBtn.addEventListener('click', () => {
        if (state.currentStep === state.totalSteps) {
            // Export when on last step
            document.getElementById('exportBtn').click();
        } else {
            goToStep(state.currentStep + 1);
        }
    });

    progressSteps.forEach(step => {
        step.addEventListener('click', () => {
            const stepNum = parseInt(step.dataset.step);
            goToStep(stepNum);
        });
    });
}

function goToStep(stepNum) {
    if (stepNum < 1 || stepNum > state.totalSteps) return;

    // Hide current section
    document.getElementById(`step-${state.currentStep}`).classList.add('hidden');

    // Update progress
    document.querySelectorAll('.progress-step').forEach((el, idx) => {
        el.classList.remove('active', 'completed');
        if (idx + 1 < stepNum) el.classList.add('completed');
        if (idx + 1 === stepNum) el.classList.add('active');
    });

    // Show new section
    state.currentStep = stepNum;
    document.getElementById(`step-${stepNum}`).classList.remove('hidden');

    // Update navigation
    updateNavButtons();

    // Update step indicator
    document.getElementById('currentStep').textContent = stepNum;

    // Update summary on MAKE IT step
    if (stepNum === 4) {
        updateSummary();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateNavButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    prevBtn.disabled = state.currentStep === 1;

    if (state.currentStep === state.totalSteps) {
        nextBtn.innerHTML = '📄 ส่งออก <span class="icon">→</span>';
    } else {
        nextBtn.innerHTML = 'ถัดไป <span class="icon">→</span>';
    }
}

// ===== Input Handlers =====
function initInputHandlers() {
    // Concept text fields
    document.querySelectorAll('#step-1 textarea').forEach(el => {
        el.addEventListener('input', (e) => {
            const key = e.target.dataset.save.replace('concept.', '');
            state.data.concept[key] = e.target.value;
            saveState();
        });
    });

    // Structure radio options
    document.querySelectorAll('.option-card').forEach(label => {
        const input = label.querySelector('input[type="radio"]');
        if (input) {
            input.addEventListener('change', () => {
                const saveKey = label.dataset.save.replace('structure.', '');
                state.data.structure[saveKey] = label.dataset.value;
                saveState();
            });
        }
    });

    // Notes
    const notesEl = document.getElementById('notes');
    if (notesEl) {
        notesEl.addEventListener('input', (e) => {
            state.data.notes = e.target.value;
            saveState();
        });
    }
}


// ===== Structure Elements Data =====
const STRUCTURE_ELEMENTS_DATA = {
    // Turn Order
    'turn-fixed': {
        icon: '👆',
        title: 'Fixed Turn Order',
        description: 'ผู้เล่นเล่นทีละคนตามลำดับที่กำหนดไว้ (ตามเข็มนาฬิกา) ทำให้ทุกคนมีเวลาคิดวางแผน และรู้ว่าใครจะเล่นต่อไป',
        examples: ['Uno', 'Love Letter', 'Splendor', 'Ticket to Ride', 'Catan'],
        image: 'image/Structure/S01.jpg'
    },
    'turn-simultaneous': {
        icon: '👥',
        title: 'Simultaneous Action',
        description: 'ผู้เล่นทุกคนตัดสินใจและทำ action ไปพร้อมกัน โดยเปิดเผยพร้อมกัน ทำให้เกมเร็วขึ้นและลดเวลารอคอย',
        examples: ['Dixit', 'Sushi Go!', 'Ultimate Werewolf', '7 Wonders', 'Between Two Cities'],
        image: 'image/Structure/S02.jpg'
    },
    'turn-dynamic': {
        icon: '🔄',
        title: 'Dynamic Round',
        description: 'ลำดับการเล่นเปลี่ยนแปลงไปในแต่ละรอบตามเงื่อนไข เช่น คนที่ใช้ทรัพยากรน้อยสุดจะได้เล่นก่อน หรือตามการ์ดที่เลือก',
        examples: ['Power Grid', 'Terraforming Mars', 'Stone Age', 'Agricola', 'Small World'],
        image: 'image/Structure/S03.jpg'
    },
    'turn-realtime': {
        icon: '⚡',
        title: 'Real-Time',
        description: 'ไม่มีการผลัดกันเล่น ทุกคนแข่งความเร็วทำ action พร้อมกัน ใครเร็วใครได้ เหมาะกับเกมปาร์ตี้ที่ต้องการความตื่นเต้น',
        examples: ['Spot It!', 'Kitchen Rush', 'SET', 'Galaxy Trucker', 'Captain Sonar'],
        image: 'image/Structure/S04.jpg'
    },
    // Challenge
    'challenge-competitive': {
        icon: '⚔️',
        title: 'Competitive',
        description: 'ผู้เล่นแข่งขันกันโดยตรง มีผู้ชนะและผู้แพ้ เป้าหมายคือทำให้ตัวเองได้เปรียบมากที่สุด',
        examples: ['Monopoly', 'Catan', 'Splendor', 'Ticket to Ride', 'Azul'],
        image: 'image/Challenge/C01.jpg'
    },
    'challenge-cooperative': {
        icon: '🤝',
        title: 'Co-Operative',
        description: 'ผู้เล่นทุกคนร่วมมือกันต่อสู้กับเกม แพ้หรือชนะไปด้วยกัน ต้องช่วยกันวางแผนและสื่อสาร',
        examples: ['Pandemic', 'Spirit Island', 'The Crew', 'Forbidden Island', 'Flash Point'],
        image: 'image/Challenge/C02.jpg'
    },
    'challenge-team': {
        icon: '👨‍👩‍👧‍👦',
        title: 'Team',
        description: 'แบ่งผู้เล่นออกเป็นทีมเพื่อแข่งขันกัน อาจมีบทบาทพิเศษหรือสายลับที่ซ่อนอยู่',
        examples: ['Codenames', 'Captain Sonar', 'The Resistance', 'Blood on the Clocktower'],
        image: 'image/Challenge/C03.jpg'
    },
    'challenge-solo': {
        icon: '🎭',
        title: 'Solo',
        description: 'เกมที่สามารถเล่นได้คนเดียว โดยแข่งกับตัวเอง เวลา หรือคะแนนสูงสุด',
        examples: ['Friday', 'Mage Knight', 'Spirit Island Solo', 'Robinson Crusoe'],
        image: 'image/Challenge/C04.jpg'
    },
    // Winning
    'winning-race': {
        icon: '🏃',
        title: 'Race',
        description: 'คนแรกที่บรรลุเป้าหมายที่กำหนดจะเป็นผู้ชนะ เช่น ได้ 10 แต้ม หรือสร้างอาคารครบ',
        examples: ['Catan', 'Machi Koro', 'Dominion', 'Century: Spice Road'],
        image: 'image/Winning/W01.jpg'
    },
    'winning-points': {
        icon: '💯',
        title: 'Victory Points',
        description: 'เมื่อเกมจบ ผู้ที่มีคะแนนมากที่สุดจะเป็นผู้ชนะ คะแนนอาจมาจากหลายแหล่ง',
        examples: ['Ticket to Ride', 'Wingspan', 'Agricola', '7 Wonders', 'Terraforming Mars'],
        image: 'image/Winning/W02.jpg'
    },
    'winning-elimination': {
        icon: '👑',
        title: 'Player Elimination',
        description: 'ผู้เล่นคนสุดท้ายที่ยังอยู่ในเกมจะเป็นผู้ชนะ คนอื่นๆ จะถูกคัดออกไปทีละคน',
        examples: ['Ultimate Werewolf', 'Bang!', 'Secret Hitler', 'Love Letter'],
        image: 'image/Winning/W03.jpg'
    },
    // End Game
    'end-rounds': {
        icon: '🔢',
        title: 'Fixed Rounds',
        description: 'เกมจบเมื่อเล่นครบจำนวนรอบที่กำหนดไว้ ทำให้รู้ล่วงหน้าว่าเกมจะยาวเท่าไหร่',
        examples: ['Wingspan', 'Sushi Go!', '7 Wonders', 'Azul'],
        image: 'image/Ending/E01.jpg'
    },
    'end-mission': {
        icon: '✅',
        title: 'Complete Mission',
        description: 'เกมจบเมื่อมีผู้เล่นบรรลุเป้าหมายที่กำหนด เช่น ได้ 10 แต้มชัยชนะ หรือทายคำได้ครบ',
        examples: ['Catan', 'Codenames', 'Dominion', 'Century: Spice Road'],
        image: 'image/Ending/E02.jpg'
    },
    'end-time': {
        icon: '⏰',
        title: 'Time Limit',
        description: 'เกมจบเมื่อหมดเวลาที่กำหนด สร้างความกดดันและความตื่นเต้น',
        examples: ['Kitchen Rush', 'Exit', 'Magic Maze', 'XCOM'],
        image: 'image/Ending/E03.jpg'
    },
    'end-resources': {
        icon: '📦',
        title: 'Resources Out',
        description: 'เกมจบเมื่อทรัพยากรกลางหมด เช่น ตั๋วหมด การ์ดหมด หรือโทเคนหมด',
        examples: ['Ticket to Ride', 'Pandemic', 'Splendor', 'Stone Age'],
        image: 'image/Ending/E04.jpg'
    },
    'end-deck': {
        icon: '🎴',
        title: 'Deck Depleted',
        description: 'เกมจบเมื่อหยิบการ์ดใบสุดท้ายจากกอง หรือกองไพ่หมด',
        examples: ['Love Letter', 'Point Salad', 'Jaipur', 'Star Realms'],
        image: 'image/Ending/E05.jpg'
    }
};

// ===== Fun Elements Data =====
const FUN_ELEMENTS_DATA = {
    // Fun with Players
    'take-that': {
        icon: '💢',
        title: 'Take That (แกล้งกัน)',
        description: 'ใช้ความสามารถในเกมเพื่อโจมตีหรือขัดขวางผู้เล่นคนอื่นได้ ทำให้เกิดความหมั่นไส้และความสนุกจากการแก้แค้น',
        examples: ['Exploding Kittens', 'King of Tokyo', 'Unstable Unicorns', 'Muffin Time', 'Coup'],
        image: 'image/Fun/F01.jpg'
    },
    'negotiation': {
        icon: '🤝',
        title: 'Negotiation (เจรจา)',
        description: 'เจรจาต่อรอง พูดคุย โน้มน้าว และแลกเปลี่ยนผลประโยชน์กับผู้เล่นอื่น เพื่อให้ได้ผลลัพธ์ตามที่ต้องการ',
        examples: ['Chinatown', "I'm the Boss", 'Catan', 'Ultimate Werewolf', 'Sheriff of Nottingham'],
        image: 'image/Fun/F02.jpg'
    },
    'betting': {
        icon: '🎰',
        title: 'Betting/Bluffing (เดิมพัน)',
        description: 'ลงเงินหรือทรัพย์สินเป็นตัวประกันเพื่อเดิมพันผลลัพธ์ หรือการลักไก่ (Bluff) เพื่อหลอกล่อผู้เล่นคนอื่น',
        examples: ['Poker', 'Camel Up', 'Ready Set Bet', 'Sheriff of Nottingham', 'Coup'],
        image: 'image/Fun/F03.jpg'
    },
    'auction': {
        icon: '💰',
        title: 'Auction (ประมูล)',
        description: 'จ่ายเงินหรือแต้มเพื่อแข่งขันกันครอบครองทรัพยากร โดยผู้ที่ให้มากที่สุดจะชนะ หรือใช้วิธีการประมูลรูปแบบอื่นๆ',
        examples: ['For Sale', 'Modern Art', 'Power Grid', 'Ra', 'Stockpile'],
        image: 'image/Fun/F04.jpg'
    },
    'voting': {
        icon: '🗳️',
        title: 'Voting (โหวต)',
        description: 'ตัดสินผลลัพธ์ผ่านการลงคะแนนเสียงร่วมกัน มักใช้ร่วมกับการเจรจาเพื่อหาพวกพ้อง',
        examples: ['Ultimate Werewolf', 'Avalon', 'Spyfall', 'Secret Hitler', 'Insider'],
        image: 'image/Fun/F05.jpg'
    },
    'clues': {
        icon: '🔍',
        title: 'Clues (ใบ้คำ)',
        description: 'ใบ้ให้ผู้เล่นอีกฝั่งทำตามเงื่อนไข หรือทายคำตอบ โดยมักมีข้อจำกัดในการสื่อสาร',
        examples: ['Dixit', 'Spyfall', 'Hues and Cues', 'Decrypto', 'Wavelength', 'คำต้องห้าม'],
        image: 'image/Fun/F06.jpg'
    },
    'roleplay': {
        icon: '🎭',
        title: 'Role Playing',
        description: 'ผู้เล่นรับบทบาทสมมติที่มีความสามารถหรือเป้าหมายต่างกัน และสร้างเรื่องราวร่วมกันในเกม',
        examples: ['Gloomhaven', 'Arkham Horror', 'Dead of Winter', 'Mansions of Madness', 'T.I.M.E Stories'],
        image: 'image/Fun/F07.jpg'
    },

    // Fun with Management
    'action-queue': {
        icon: '📋',
        title: 'Action Queue (ชุดคำสั่ง)',
        description: 'วางแผนและกำหนดลำดับคำสั่งที่จะทำไว้ล่วงหน้า แล้วจึงเปิดแสดงผลตามลำดับทีละขั้นตอน',
        examples: ['Colt Express', 'Robo Rally', 'Walk the Plank!', 'Heat: Pedal to the Metal', 'Room 25'],
        image: 'image/Fun/F08.jpg'
    },
    'drafting': {
        icon: '🃏',
        title: 'Drafting (เลือกการ์ด)',
        description: 'เลือกทรัพยากรที่ดีที่สุดจากตัวเลือกที่มีจำกัด แล้วส่งต่อส่วนที่เหลือให้ผู้เล่นคนถัดไป',
        examples: ['Sushi Go!', '7 Wonders', 'Splendor', 'Pizza Master', 'Bunny Kingdom'],
        image: 'image/Fun/F09.jpg'
    },
    'deck-building': {
        icon: '📚',
        title: 'Deck/Bag Building',
        description: 'เริ่มจากทรัพยากรพื้นฐาน และค่อยๆ เพิ่มพูนหรือปรับปรุงกองการ์ด/ถุงสุ่มของตัวเองให้เก่งขึ้นระหว่างเล่น',
        examples: ['Star Realms', 'Clank!', 'Orleans', 'Challenger!', 'Lost Ruins of Arnak'],
        image: 'image/Fun/F10.jpg'
    },
    'engine-building': {
        icon: '⚙️',
        title: 'Engine Building',
        description: 'สร้างระบบที่ช่วยขยายขีดความสามารถในการผลิตหรือทำแต้ม ทำให้ยิ่งเล่นยิ่งได้รับผลตอบแทนมากขึ้นเรื่อยๆ',
        examples: ['Gizmos', 'Splendor', 'Machi Koro 2', 'Wingspan', 'Furnace'],
        image: 'image/Fun/F11.jpg'
    },
    'worker-placement': {
        icon: '👷',
        title: 'Worker Placement',
        description: 'ส่งตัวละครไปวางในช่องพื้นที่ต่างๆ เพื่อรับผลตอบแทนหรือทำแอคชั่น โดยพื้นที่นั้นมักมีจำกัด',
        examples: ['Caylus', 'Agricola', 'Stone Age', 'Lords of Waterdeep', 'Everdell'],
        image: 'image/Fun/F12.jpg'
    },

    // Fun with Component
    'dice': {
        icon: '🎲',
        title: 'Dice Rolling',
        description: 'ความสนุกจากการทอยลูกเต๋า การบริหารความเสี่ยง และการเลือกใช้หน้าเต๋าให้เกิดประโยชน์สูงสุด',
        examples: ["Can't Stop", 'Sagrada', 'Las Vegas', 'King of Tokyo', 'Machi Koro'],
        image: 'image/Fun/F13.jpg'
    },
    'dexterity': {
        icon: '🤹',
        title: 'Dexterity (รูปทรง)',
        description: 'ใช้ทักษะทางกายภาพ เช่น การหยิบ วาง เรียง ดีด หรือทรงตัวอุปกรณ์ เพื่อให้บรรลุเป้าหมาย',
        examples: ['Buffet Boss', 'Klask', 'Drop It', "Flick 'em Up!", 'Ghost Blitz'],
        image: 'image/Fun/F14.jpg'
    },
    'map-movement': {
        icon: '🗺️',
        title: 'Map Movement',
        description: 'การเดินตัวละครหรือยูนิตไปบนแผนที่เพื่อไปยังจุดหมาย ยึดพื้นที่ หรือทำภารกิจ',
        examples: ['Ticket to Ride', 'Monopoly', 'Chess', 'Cyclades', 'El Dorado'],
        image: 'image/Fun/F15.jpg'
    },
    'tile-laying': {
        icon: '🧱',
        title: 'Tile Laying',
        description: 'วางแผ่นพื้นที่ต่อกันเพื่อให้เกิดลวดลาย เส้นทาง หรืออาณาเขตตามเงื่อนไขที่กำหนด',
        examples: ['Carcassonne', 'Suburbia', 'Taluva', 'Cascadia', 'Patchwork', 'Project L'],
        image: 'image/Fun/F16.jpg'
    },
    'cards': {
        icon: '🃏',
        title: 'Card Management',
        description: 'บริหารจัดการการ์ดในมือ เลือกใช้การ์ดให้ถูกจังหวะ หรือทำคอมโบจากการ์ด',
        examples: ['Brass', 'Spirit Island', 'Wingspan', 'Evolution', 'Challenger!'],
        image: 'image/Fun/F17.jpg'
    },
    'area-control': {
        icon: '🏰',
        title: 'Area Control',
        description: 'แย่งชิงพื้นที่บนกระดานเพื่อให้มีอำนาจเหนือคู่แข่ง หรือได้รับผลประโยชน์จากพื้นที่นั้น',
        examples: ['Small World', 'Go (หมากล้อม)', 'A Game of Thrones', 'Root', 'El Grande'],
        image: 'image/Fun/F18.jpg'
    },
    'paper-pencil': {
        icon: '✏️',
        title: 'Paper & Pencil',
        description: 'ใช้การขีดเขียน วาดรูป หรือกากบาทลงบนกระดาษบันทึกผลตามเงื่อนไขของเกม (Roll & Write)',
        examples: ['Cartographers', 'Paper Dungeons', "That's Pretty Clever!", 'QWIXX', 'Just One', 'Railroad Ink'],
        image: 'image/Fun/F19.jpg'
    },

    // Fun with Resource
    'ownership': {
        icon: '🏠',
        title: 'Investment/Ownership',
        description: 'ได้รับประโยชน์จากการเป็นเจ้าของพื้นที่หรือทรัพยากร และเก็บเกี่ยวผลตอบแทนจากผู้อื่น',
        examples: ['Monopoly', 'Chinatown', 'Everdell', 'Lords of Waterdeep', 'Stockpile'],
        image: 'image/Fun/F20.jpg'
    },
    'dynamic-value': {
        icon: '📈',
        title: 'Dynamic Value',
        description: 'มูลค่าของทรัพยากรหรือหุ้นสามารถเปลี่ยนแปลงขึ้นลงได้ ตามอุปสงค์อุปทานหรือเหตุการณ์ในเกม',
        examples: ['Point Salad', 'Stockpile', 'Clans of Caledonia', 'Power Grid', 'Modern Art'],
        image: 'image/Fun/F21.jpg'
    },
    'market': {
        icon: '🏪',
        title: 'Market/Trading',
        description: 'มีระบบตลาดกลางสำหรับการซื้อขาย หรือแลกเปลี่ยนทรัพยากรระหว่างผู้เล่นได้อย่างอิสระ',
        examples: ['Catan', 'Chinatown', 'Power Grid', 'Gizmos', 'Century: Spice Road'],
        image: 'image/Fun/F22.jpg'
    },
    'loans': {
        icon: '🏦',
        title: 'Loans (กู้ยืม)',
        description: 'สามารถนำทรัพยากรในอนาคตมาใช้ก่อนได้ แต่ต้องแบกรับภาระดอกเบี้ยหรือความเสี่ยงในการใช้คืน',
        examples: ['Brass: Birmingham', 'Le Havre', 'Container', 'Agricola', 'Food Chain Magnate'],
        image: 'image/Fun/F23.jpg'
    },
    'set-collection': {
        icon: '🎴',
        title: 'Set Collection',
        description: 'รวบรวมไอเทม การ์ด หรือสัญลักษณ์ให้ครบชุดเพื่อทำคะแนนหรือแลกของรางวัล',
        examples: ['Ticket to Ride', 'Point Salad', 'Wingspan', 'Bohnanza', 'Sushi Go!', 'Splendor'],
        image: 'image/Fun/F24.jpg'
    },
    'upgrades': {
        icon: '⬆️',
        title: 'Upgrades',
        description: 'พัฒนากระดาน ตัวละคร หรืออุปกรณ์ให้มีประสิทธิภาพสูงขึ้น เพื่อปลดล็อกความสามารถใหม่',
        examples: ['Scythe', 'Terra Mystica', 'Eclipse', 'Through the Ages', 'Great Western Trail'],
        image: 'image/Fun/F25.jpg'
    },

    // Fun with Uncertainty
    'randomness': {
        icon: '🎲',
        title: 'Output Randomness',
        description: 'ตัดสินผลลัพธ์ของการกระทำด้วยการสุ่ม (เช่น ทอยเต๋า, จั่วการ์ด) ทำให้ต้องลุ้นและบริหารความเสี่ยง',
        examples: ['Monopoly', 'Camel Up', 'Catan', 'Port Royal', 'Clank!'],
        image: 'image/Fun/F26.jpg'
    },
    'events': {
        icon: '⚡',
        title: 'Random Events',
        description: 'เกิดเหตุการณ์ไม่คาดฝันที่ส่งผลกระทบต่อผู้เล่นทุกคน ทำให้ต้องปรับเปลี่ยนแผนกะทันหัน',
        examples: ['Robinson Crusoe', 'Dead of Winter', 'Eldritch Horror', 'Pandemic', 'Nemesis'],
        image: 'image/Fun/F27.jpg'
    },
    'push-luck': {
        icon: '🍀',
        title: 'Push Your Luck',
        description: 'ตัดสินใจว่าจะ "เสี่ยงต่อ" เพื่อรางวัลที่ใหญ่ขึ้น หรือ "พอแค่นี้" เพื่อรักษาที่มีอยู่ (โลภมากอาจลาภหาย)',
        examples: ['Can\'t Stop', 'Port Royal', 'Incan Gold', 'Celestia', 'Quacks of Quedlinburg'],
        image: 'image/Fun/F28.jpg'
    },
    'variable-setup': {
        icon: '🔀',
        title: 'Variable Setup',
        description: 'การเตรียมเกมแต่ละครั้งมีความแตกต่างกัน เช่น แผนที่เปลี่ยน ความสามารถเปลี่ยน ทำให้เล่นซ้ำได้ไม่เบื่อ',
        examples: ['Dominion', 'Kingdom Builder', 'Catan', 'Root', 'Spirit Island'],
        image: 'image/Fun/F29.jpg'
    },
    'rule-change': {
        icon: '📜',
        title: 'Rule Changing',
        description: 'กฎกติกาของเกมสามารถเปลี่ยนแปลงได้ระหว่างเล่น ทำให้ผู้เล่นต้องปรับตัวตลอดเวลา',
        examples: ['Fluxx', 'Red7', 'We Didn\'t Playtest This at All', 'Innovation'],
        image: 'image/Fun/F30.jpg'
    },
    'matching': {
        icon: '🔗',
        title: 'Matching/Trick Taking',
        description: 'ต้องลงการ์ดให้สอดคล้องกับเงื่อนไข (เช่น สีเดียวกัน เลขเดียวกัน) หรือกินรวบไพ่กองกลาง',
        examples: ['Uno', 'The Crew', 'Skull King', 'Tichu', 'Jungle Speed'],
        image: 'image/Fun/F31.jpg'
    },
    'deduction': {
        icon: '🔎',
        title: 'Deduction (สืบสวน)',
        description: 'รวบรวมข้อมูลที่มีอยู่จำกัด ตัดความเป็นไปได้ เพื่อค้นหาความจริงที่ซ่อนอยู่',
        examples: ['Cluedo', 'Cryptid', 'The Search for Planet X', 'Deception: Murder in Hong Kong', 'Love Letter'],
        image: 'image/Fun/F32.jpg'
    },
    'comm-limits': {
        icon: '🤫',
        title: 'Communication Limits',
        description: 'จำกัดการสื่อสาร (ห้ามพูด, ห้ามทำท่าทาง) ทำให้ต้องหาวิธีสื่อสารด้วยวิธีอื่นหรือเดาใจเพื่อน',
        examples: ['The Mind', 'The Crew', 'Hanabi', 'Magic Maze', 'Fiesta de los Muertos'],
        image: 'image/Fun/F33.jpg'
    },
    'memory': {
        icon: '🧠',
        title: 'Memory',
        description: 'ต้องจดจำข้อมูลที่เคยเปิดเผยหรือตำแหน่งของสิ่งของ เพื่อนำมาใช้ประโยชน์ในภายหลัง',
        examples: ['Memoarrr!', 'Chicken Cha Cha Cha', 'Codenames', 'Trio', 'Déjà Vu'],
        image: 'image/Fun/F34.jpg'
    }
};



// ===== Fun Elements =====
function initFunElements() {
    const checkboxes = document.querySelectorAll('input[name="funElements"]');

    checkboxes.forEach(cb => {
        cb.addEventListener('change', (e) => {
            const value = e.target.value;

            if (e.target.checked) {
                state.data.funElements.push(value);
                // Show warning if exceeding recommended amount
                if (state.data.funElements.length > state.maxFunElements) {
                    showToast(`⚠️ เลือกเกิน ${state.maxFunElements} รายการแล้ว (แนะนำ 2)`);
                }
            } else {
                state.data.funElements = state.data.funElements.filter(v => v !== value);
            }

            updateFunCounter();
            saveState();
        });
    });
}

function initFunDetails() {
    const funChips = document.querySelectorAll('.fun-chip');
    const detailsPlaceholder = document.querySelector('.fun-details-sidebar .details-placeholder');
    const detailsContent = document.getElementById('funDetailsContent');
    const imageCard = document.getElementById('funImageCard');

    // UI Elements
    const detailIcon = document.getElementById('detailIcon');
    const detailTitle = document.getElementById('detailTitle');
    const detailDescription = document.getElementById('detailDescription');
    const detailExamples = document.getElementById('detailExamples');
    const detailImage = document.getElementById('detailImage');

    // Track the last selected (checked) fun element
    let lastSelectedFunId = null;

    // Helper function to show details
    function showDetails(funId) {
        const data = FUN_ELEMENTS_DATA[funId];
        if (data) {
            // Hide placeholder, show content
            detailsPlaceholder.classList.add('hidden');
            detailsContent.classList.remove('hidden');

            // Update content
            detailIcon.textContent = data.icon;
            detailTitle.textContent = data.title;
            detailDescription.textContent = data.description;

            // Update image card
            if (data.image) {
                detailImage.src = data.image;
                detailImage.alt = data.title;
                imageCard.classList.remove('hidden');
            } else {
                imageCard.classList.add('hidden');
            }

            // Update examples
            detailExamples.innerHTML = data.examples
                .map(ex => `<span class="example-tag">${ex}</span>`)
                .join('');
        }
    }

    // Helper function to hide details (show placeholder)
    function hideDetails() {
        detailsPlaceholder.classList.remove('hidden');
        detailsContent.classList.add('hidden');
        imageCard.classList.add('hidden');
    }

    // Helper to get the last selected funId from state
    function getLastSelectedFunId() {
        const selected = state.data.funElements;
        if (selected.length > 0) {
            return selected[selected.length - 1];
        }
        return null;
    }

    // Update lastSelectedFunId and show details for it
    function updateLastSelected() {
        lastSelectedFunId = getLastSelectedFunId();
        if (lastSelectedFunId) {
            showDetails(lastSelectedFunId);
        } else {
            hideDetails();
        }
    }

    // Initialize: show details for last selected if any
    updateLastSelected();

    funChips.forEach(chip => {
        const checkbox = chip.querySelector('input[type="checkbox"]');
        const funId = chip.dataset.funId;

        // When checkbox changes, update the last selected
        if (checkbox) {
            checkbox.addEventListener('change', () => {
                // Small delay to let state update
                setTimeout(() => {
                    updateLastSelected();
                }, 10);
            });
        }

        // Hover handling - show on mouseenter (preview)
        chip.addEventListener('mouseenter', () => {
            showDetails(funId);
        });

        // On mouseleave, go back to last selected (if any)
        chip.addEventListener('mouseleave', () => {
            if (lastSelectedFunId) {
                showDetails(lastSelectedFunId);
            } else {
                hideDetails();
            }
        });
    });
}


// ===== Structure Details Sidebar =====
function initStructureDetails() {
    const optionCards = document.querySelectorAll('#step-2 .option-card[data-structure-id]');
    const detailsPlaceholder = document.getElementById('structurePlaceholder');
    const detailsContent = document.getElementById('structureDetailsContent');
    const imageCard = document.getElementById('structureImageCard');

    // UI Elements
    const detailIcon = document.getElementById('structureDetailIcon');
    const detailTitle = document.getElementById('structureDetailTitle');
    const detailDescription = document.getElementById('structureDetailDescription');
    const detailExamples = document.getElementById('structureDetailExamples');
    const detailImage = document.getElementById('structureDetailImage');

    // Track the last selected structure option
    let lastSelectedId = null;

    // Helper function to show details
    function showDetails(structureId) {
        const data = STRUCTURE_ELEMENTS_DATA[structureId];
        if (data) {
            detailsPlaceholder.classList.add('hidden');
            detailsContent.classList.remove('hidden');

            detailIcon.textContent = data.icon;
            detailTitle.textContent = data.title;
            detailDescription.textContent = data.description;

            if (data.image) {
                detailImage.src = data.image;
                detailImage.alt = data.title;
                imageCard.classList.remove('hidden');
            } else {
                imageCard.classList.add('hidden');
            }

            detailExamples.innerHTML = data.examples
                .map(ex => `<span class="example-tag">${ex}</span>`)
                .join('');
        }
    }

    // Helper function to hide details
    function hideDetails() {
        detailsPlaceholder.classList.remove('hidden');
        detailsContent.classList.add('hidden');
        imageCard.classList.add('hidden');
    }

    // Helper to get the last selected structure ID from state
    function getLastSelectedId() {
        // Check all structure values and return the most recent non-null
        const structure = state.data.structure;
        const keys = ['turnOrder', 'challenge', 'winning', 'endGame'];

        for (const key of keys.reverse()) {
            if (structure[key]) {
                // Map value back to structure-id format
                const prefix = key === 'turnOrder' ? 'turn' :
                    key === 'challenge' ? 'challenge' :
                        key === 'winning' ? 'winning' : 'end';
                return `${prefix}-${structure[key]}`;
            }
        }
        return null;
    }

    // Update lastSelectedId and show details
    function updateLastSelected() {
        lastSelectedId = getLastSelectedId();
        if (lastSelectedId) {
            showDetails(lastSelectedId);
        }
    }

    // Initialize: show details for last selected if any
    updateLastSelected();

    optionCards.forEach(card => {
        const radio = card.querySelector('input[type="radio"]');
        const structureId = card.dataset.structureId;

        // When radio changes, update the last selected
        if (radio) {
            radio.addEventListener('change', () => {
                setTimeout(() => {
                    lastSelectedId = structureId;
                    showDetails(structureId);
                }, 10);
            });
        }

        // Hover handling - show on mouseenter (preview)
        card.addEventListener('mouseenter', () => {
            showDetails(structureId);
        });

        // On mouseleave, go back to last selected (if any)
        card.addEventListener('mouseleave', () => {
            if (lastSelectedId) {
                showDetails(lastSelectedId);
            } else {
                hideDetails();
            }
        });
    });
}


function updateFunCounter() {
    const counter = document.getElementById('funCount');
    if (counter) {
        counter.textContent = state.data.funElements.length;

        // Change color if exceeding recommended amount
        const counterParent = counter.closest('.selection-counter');
        if (counterParent) {
            if (state.data.funElements.length > state.maxFunElements) {
                counterParent.style.background = 'rgba(249, 115, 22, 0.2)';
                counterParent.style.color = '#f97316';
            } else {
                counterParent.style.background = '';
                counterParent.style.color = '';
            }
        }
    }
}

// ===== Components =====
function initComponents() {
    const addBtn = document.getElementById('addComponentBtn');
    addBtn.addEventListener('click', () => addComponentRow());

    // Initial remove button handler
    document.querySelector('.component-list').addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-component')) {
            const item = e.target.closest('.component-item');
            const items = document.querySelectorAll('.component-item');
            if (items.length > 1) {
                item.remove();
                updateComponentsState();
            }
        }
    });

    // Input change handlers
    document.querySelector('.component-list').addEventListener('input', updateComponentsState);
}

function addComponentRow(name = '', qty = '') {
    const list = document.querySelector('.component-list');
    const index = list.children.length;

    const item = document.createElement('div');
    item.className = 'component-item';
    item.innerHTML = `
    <input type="text" class="component-name" placeholder="ชื่ออุปกรณ์" value="${name}">
    <input type="number" class="component-qty" placeholder="จำนวน" min="1" value="${qty}">
    <button class="btn-icon remove-component" aria-label="ลบอุปกรณ์">×</button>
  `;

    list.appendChild(item);
}

function updateComponentsState() {
    const items = document.querySelectorAll('.component-item');
    state.data.components = [];

    items.forEach(item => {
        const name = item.querySelector('.component-name').value;
        const qty = item.querySelector('.component-qty').value;
        if (name || qty) {
            state.data.components.push({ name, qty });
        }
    });

    saveState();
}

// ===== Summary =====
function updateSummary() {
    const container = document.getElementById('designSummary');

    const conceptFilled = Object.values(state.data.concept).some(v => v);
    const structureFilled = Object.values(state.data.structure).some(v => v);
    const funFilled = state.data.funElements.length > 0;

    if (!conceptFilled && !structureFilled && !funFilled) {
        container.innerHTML = '<p class="empty-state">กรุณากรอกข้อมูลในขั้นตอนก่อนหน้า</p>';
        return;
    }

    let html = '';

    // Concept
    if (conceptFilled) {
        html += '<div class="summary-section"><h4>💡 Concept</h4>';
        Object.entries(state.data.concept).forEach(([key, value]) => {
            if (value) {
                const labels = {
                    who: 'ใคร',
                    feeling: 'รู้สึก',
                    action: 'ทำอะไร',
                    goal: 'เป้าหมาย',
                    obstacle: 'อุปสรรค'
                };
                html += `<p><strong>${labels[key]}:</strong> ${value}</p>`;
            }
        });
        html += '</div>';
    }

    // Structure
    if (structureFilled) {
        html += '<div class="summary-section"><h4>🏗️ Structure</h4><ul>';

        const structureLabels = {
            turnOrder: {
                label: 'Turn Order',
                values: {
                    fixed: 'Fixed Turn Order (เล่นทีละคน)',
                    simultaneous: 'Simultaneous Action (เล่นพร้อมกัน)',
                    dynamic: 'Dynamic Round (เปลี่ยนลำดับ)',
                    realtime: 'Real-Time (แข่งความเร็ว)'
                }
            },
            challenge: {
                label: 'Challenge',
                values: {
                    competitive: 'Competitive (แข่งขัน)',
                    cooperative: 'Co-Operative (ร่วมมือ)',
                    team: 'Team (ทีม)',
                    solo: 'Solo (เดี่ยว)'
                }
            },
            winning: {
                label: 'Winning',
                values: {
                    race: 'Race (เป็นคนแรก)',
                    points: 'Victory Points (คะแนน)',
                    elimination: 'Player Elimination (เหลือรอด)'
                }
            },
            endGame: {
                label: 'End',
                values: {
                    rounds: 'Fixed Rounds (รอบแน่นอน)',
                    mission: 'Complete Mission (บรรลุเป้าหมาย)',
                    time: 'Time Limit (จำกัดเวลา)',
                    resources: 'Resources Out (ของหมด)'
                }
            }
        };

        Object.entries(state.data.structure).forEach(([key, value]) => {
            if (value && structureLabels[key]) {
                const label = structureLabels[key].label;
                const valueLabel = structureLabels[key].values[value] || value;
                html += `<li><strong>${label}:</strong> ${valueLabel}</li>`;
            }
        });

        html += '</ul></div>';
    }

    // Fun Elements
    if (funFilled) {
        html += '<div class="summary-section"><h4>🎮 Fun Elements</h4><ul>';

        const funLabels = {
            'take-that': '💢 Take That',
            'negotiation': '🤝 Negotiation',
            'betting': '🎰 Betting/Bluffing',
            'auction': '💰 Auction',
            'voting': '🗳️ Voting',
            'clues': '🔍 Clues',
            'roleplay': '🎭 Role Playing',
            'action-queue': '📋 Action Queue',
            'drafting': '🃏 Drafting',
            'deck-building': '📚 Deck Building',
            'engine-building': '⚙️ Engine Building',
            'worker-placement': '👷 Worker Placement',
            'dice': '🎲 Dice Rolling',
            'dexterity': '🤹 Dexterity',
            'map-movement': '🗺️ Map Movement',
            'tile-laying': '🧱 Tile Laying',
            'cards': '🃏 Card Management',
            'area-control': '🏰 Area Control',
            'paper-pencil': '✏️ Paper & Pencil',
            'ownership': '🏠 Investment/Ownership',
            'dynamic-value': '📈 Dynamic Value',
            'market': '🏪 Market/Trading',
            'loans': '🏦 Loans',
            'set-collection': '🎴 Set Collection',
            'upgrades': '⬆️ Upgrades',
            'randomness': '🎲 Output Randomness',
            'events': '⚡ Random Events',
            'push-luck': '🍀 Push Your Luck',
            'variable-setup': '🔀 Variable Setup',
            'rule-change': '📜 Rule Changing',
            'matching': '🔗 Matching/Trick Taking',
            'deduction': '🔎 Deduction',
            'comm-limits': '🤫 Communication Limits',
            'memory': '🧠 Memory'
        };

        state.data.funElements.forEach(value => {
            html += `<li>${funLabels[value] || value}</li>`;
        });

        html += '</ul></div>';
    }

    container.innerHTML = html;
}

// ===== Export =====
function initExport() {
    const exportBtn = document.getElementById('exportBtn');
    const exportModal = document.getElementById('exportModal');
    const closeModal = exportModal.querySelector('.close-modal');
    const copyBtn = document.getElementById('copyExportBtn');
    const downloadBtn = document.getElementById('downloadExportBtn');
    const exportContent = document.getElementById('exportContent');

    exportBtn.addEventListener('click', () => {
        const content = generateExportContent();
        exportContent.textContent = content;
        exportModal.classList.remove('hidden');
    });

    closeModal.addEventListener('click', () => {
        exportModal.classList.add('hidden');
    });

    exportModal.addEventListener('click', (e) => {
        if (e.target === exportModal) {
            exportModal.classList.add('hidden');
        }
    });

    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(exportContent.textContent);
            showToast('คัดลอกแล้ว!');
        } catch (e) {
            showToast('ไม่สามารถคัดลอกได้');
        }
    });

    downloadBtn.addEventListener('click', () => {
        const content = exportContent.textContent;
        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'board-game-design.md';
        a.click();
        URL.revokeObjectURL(url);
        showToast('ดาวน์โหลดแล้ว!');
    });
}

function generateExportContent() {
    let content = '# Board Game Design Document\n\n';
    content += `Generated: ${new Date().toLocaleString('th-TH')}\n\n`;
    content += '---\n\n';

    // Concept
    content += '## 💡 CONCEPT\n\n';
    const conceptLabels = {
        who: 'ใคร (Who)',
        feeling: 'รู้สึก (Feeling)',
        action: 'ทำอะไร (Action)',
        goal: 'เป้าหมาย (Goal)',
        obstacle: 'อุปสรรค (Obstacle)'
    };
    Object.entries(state.data.concept).forEach(([key, value]) => {
        content += `### ${conceptLabels[key]}\n${value || '(ยังไม่ระบุ)'}\n\n`;
    });

    // Structure
    content += '---\n\n## 🏗️ STRUCTURE\n\n';

    const structureLabels = {
        turnOrder: 'Turn Order (ลำดับการเล่น)',
        challenge: 'Challenge (ความท้าทาย)',
        winning: 'Winning (เงื่อนไขชนะ)',
        endGame: 'End Game (เงื่อนไขจบ)'
    };

    Object.entries(state.data.structure).forEach(([key, value]) => {
        content += `- **${structureLabels[key]}:** ${value || '(ยังไม่เลือก)'}\n`;
    });

    // Fun Elements
    content += '\n---\n\n## 🎮 FUN ELEMENTS\n\n';
    if (state.data.funElements.length > 0) {
        state.data.funElements.forEach(el => {
            content += `- ${el}\n`;
        });
    } else {
        content += '(ยังไม่เลือก)\n';
    }

    // Components
    content += '\n---\n\n## 🧩 COMPONENTS\n\n';
    if (state.data.components.length > 0) {
        content += '| อุปกรณ์ | จำนวน |\n|--------|-------|\n';
        state.data.components.forEach(comp => {
            if (comp.name) {
                content += `| ${comp.name} | ${comp.qty || '-'} |\n`;
            }
        });
    } else {
        content += '(ยังไม่ระบุ)\n';
    }

    // Notes
    if (state.data.notes) {
        content += '\n---\n\n## 📝 NOTES\n\n';
        content += state.data.notes;
    }

    return content;
}

// ===== Reset =====
function initReset() {
    const resetBtn = document.getElementById('resetBtn');

    resetBtn.addEventListener('click', () => {
        if (confirm('ต้องการรีเซ็ตข้อมูลทั้งหมดหรือไม่?')) {
            localStorage.removeItem('boardGameDesign');
            location.reload();
        }
    });
}

// ===== Toast =====
function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(139, 92, 246, 0.9);
    color: white;
    padding: 12px 24px;
    border-radius: 50px;
    font-size: 14px;
    font-weight: 500;
    z-index: 1000;
    animation: toastIn 0.3s ease, toastOut 0.3s ease 2.7s forwards;
  `;

    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
}

// Add toast animation to document
const style = document.createElement('style');
style.textContent = `
  @keyframes toastIn {
    from { opacity: 0; transform: translateX(-50%) translateY(20px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  @keyframes toastOut {
    from { opacity: 1; transform: translateX(-50%) translateY(0); }
    to { opacity: 0; transform: translateX(-50%) translateY(-20px); }
  }
`;
document.head.appendChild(style);
