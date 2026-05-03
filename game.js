// Constants
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 400;
const TILE_SIZE = 40;
const GRID_WIDTH = Math.floor(CANVAS_WIDTH / TILE_SIZE);
const GRID_HEIGHT = Math.floor(CANVAS_HEIGHT / TILE_SIZE);

// Enums
const EntityType = {
    PLAYER: 'player',
    ENEMY: 'enemy',
    LOOT: 'loot',
    WALL: 'wall'
};

const Rarity = {
    COMMON: 'common',
    UNCOMMON: 'uncommon',
    RARE: 'rare',
    EPIC: 'epic'
};

// Loot definitions
const LOOT_TYPES = {
    copper_ore: { id: 'copper_ore', name: 'Copper Ore', type: 'resource', rarity: Rarity.COMMON, quantity: 1 },
    iron_ore: { id: 'iron_ore', name: 'Iron Ore', type: 'resource', rarity: Rarity.UNCOMMON, quantity: 1 },
    mithril_ore: { id: 'mithril_ore', name: 'Mithril Ore', type: 'resource', rarity: Rarity.RARE, quantity: 1 },
    crystal: { id: 'crystal', name: 'Crystal Shard', type: 'resource', rarity: Rarity.EPIC, quantity: 1 },
    herb: { id: 'herb', name: 'Healing Herb', type: 'resource', rarity: Rarity.COMMON, quantity: 2 },
    essence: { id: 'essence', name: 'Monster Essence', type: 'resource', rarity: Rarity.RARE, quantity: 1 },
    dust: { id: 'dust', name: 'Dragon Dust', type: 'resource', rarity: Rarity.EPIC, quantity: 1 }
};

// Recipes
const RECIPES = [
    {
        name: 'Health Potion',
        result: { id: 'health_potion', name: 'Health Potion', type: 'resource', rarity: Rarity.COMMON, quantity: 1 },
        ingredients: [{ itemId: 'herb', quantity: 5 }]
    },
    {
        name: 'Iron Sword',
        result: { id: 'iron_sword', name: 'Iron Sword', type: 'weapon', rarity: Rarity.UNCOMMON, quantity: 1, damage: 15 },
        ingredients: [{ itemId: 'iron_ore', quantity: 3 }]
    },
    {
        name: 'Steel Sword',
        result: { id: 'steel_sword', name: 'Steel Sword', type: 'weapon', rarity: Rarity.RARE, quantity: 1, damage: 25 },
        ingredients: [{ itemId: 'iron_ore', quantity: 5 }, { itemId: 'copper_ore', quantity: 2 }]
    },
    {
        name: 'Leather Armor',
        result: { id: 'leather_armor', name: 'Leather Armor', type: 'armor', rarity: Rarity.UNCOMMON, quantity: 1, defense: 10 },
        ingredients: [{ itemId: 'copper_ore', quantity: 4 }]
    },
    {
        name: 'Iron Armor',
        result: { id: 'iron_armor', name: 'Iron Armor', type: 'armor', rarity: Rarity.RARE, quantity: 1, defense: 20 },
        ingredients: [{ itemId: 'iron_ore', quantity: 5 }, { itemId: 'mithril_ore', quantity: 2 }]
    }
];

class DungeonGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.canvas.width = CANVAS_WIDTH;
        this.canvas.height = CANVAS_HEIGHT;

        this.gameState = {
            player: { x: 8, y: 8, type: EntityType.PLAYER, health: 100, maxHealth: 100 },
            enemies: [],
            loot: [],
            walls: [],
            floorLevel: 1,
            inventory: [],
            equipment: { weapon: null, armor: null },
            message: 'Welcome to the Infinite Dungeon! Defeat enemies and collect loot.',
            pendingLoot: []
        };

        this.generateRoom();
        this.setupControls();
        this.setupModals();
        this.gameLoop();
    }

    generateRoom() {
        this.gameState.enemies = [];
        this.gameState.loot = [];
        this.gameState.walls = [];

        // Generate walls
        for (let i = 0; i < 20 + this.gameState.floorLevel; i++) {
            const x = Math.floor(Math.random() * GRID_WIDTH);
            const y = Math.floor(Math.random() * GRID_HEIGHT);

            if (Math.abs(x - 8) < 3 && Math.abs(y - 8) < 3) continue;

            this.gameState.walls.push({ x, y, type: EntityType.WALL });
        }

        // Generate enemies
        const enemyCount = 3 + this.gameState.floorLevel + Math.floor(this.gameState.floorLevel / 3);
        for (let i = 0; i < enemyCount; i++) {
            const x = Math.floor(Math.random() * GRID_WIDTH);
            const y = Math.floor(Math.random() * GRID_HEIGHT);

            if ((x === this.gameState.player.x && y === this.gameState.player.y) ||
                this.gameState.walls.some(w => w.x === x && w.y === y)) {
                i--;
                continue;
            }

            const health = 20 + this.gameState.floorLevel * 5;
            this.gameState.enemies.push({
                x,
                y,
                type: EntityType.ENEMY,
                health,
                maxHealth: health
            });
        }

        this.updateStats();
    }

    setupControls() {
        document.getElementById('upBtn').addEventListener('click', () => this.movePlayer(0, -1));
        document.getElementById('downBtn').addEventListener('click', () => this.movePlayer(0, 1));
        document.getElementById('leftBtn').addEventListener('click', () => this.movePlayer(-1, 0));
        document.getElementById('rightBtn').addEventListener('click', () => this.movePlayer(1, 0));
        document.getElementById('attackBtn').addEventListener('click', () => this.attackNearestEnemy());
        document.getElementById('pickupBtn').addEventListener('click', () => this.pickupNearbyLoot());
        document.getElementById('nextFloorBtn').addEventListener('click', () => this.nextFloor());
        document.getElementById('inventoryBtn').addEventListener('click', () => this.showInventory());
        document.getElementById('craftBtn').addEventListener('click', () => this.showCrafting());

        window.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    this.movePlayer(0, -1);
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    this.movePlayer(0, 1);
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.movePlayer(-1, 0);
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.movePlayer(1, 0);
                    break;
                case ' ':
                    this.attackNearestEnemy();
                    e.preventDefault();
                    break;
                case 'i':
                case 'I':
                    this.showInventory();
                    break;
                case 'c':
                case 'C':
                    this.showCrafting();
                    break;
            }
        });
    }

    setupModals() {
        document.getElementById('closeInventory').addEventListener('click', () => this.hideModal('inventoryModal'));
        document.getElementById('closeCrafting').addEventListener('click', () => this.hideModal('craftingModal'));

        window.addEventListener('click', (e) => {
            const inventoryModal = document.getElementById('inventoryModal');
            const craftingModal = document.getElementById('craftingModal');

            if (e.target === inventoryModal) this.hideModal('inventoryModal');
            if (e.target === craftingModal) this.hideModal('craftingModal');
        });
    }

    movePlayer(dx, dy) {
        const newX = this.gameState.player.x + dx;
        const newY = this.gameState.player.y + dy;

        if (newX < 0 || newX >= GRID_WIDTH || newY < 0 || newY >= GRID_HEIGHT) {
            this.gameState.message = '❌ Can\'t go that way!';
            return;
        }

        if (this.gameState.walls.some(w => w.x === newX && w.y === newY)) {
            this.gameState.message = '🧱 There\'s a wall!';
            return;
        }

        const enemy = this.gameState.enemies.find(e => e.x === newX && e.y === newY);
        if (enemy) {
            this.gameState.message = '⚔️ You bumped into an enemy!';
            return;
        }

        this.gameState.player.x = newX;
        this.gameState.player.y = newY;
        this.gameState.message = '👣 You moved.';

        this.moveEnemies();
        this.updateStats();
    }

    moveEnemies() {
        this.gameState.enemies.forEach(enemy => {
            const dx = Math.sign(this.gameState.player.x - enemy.x);
            const dy = Math.sign(this.gameState.player.y - enemy.y);

            const newX = enemy.x + dx;
            const newY = enemy.y + dy;

            if (newX >= 0 && newX < GRID_WIDTH && newY >= 0 && newY < GRID_HEIGHT &&
                !this.gameState.walls.some(w => w.x === newX && w.y === newY) &&
                !this.gameState.enemies.some(e => e !== enemy && e.x === newX && e.y === newY)) {
                
                enemy.x = newX;
                enemy.y = newY;

                if (enemy.x === this.gameState.player.x && enemy.y === this.gameState.player.y) {
                    const defense = this.gameState.equipment.armor?.defense || 0;
                    const damage = Math.max(5, 10 - Math.floor(defense / 5));
                    this.gameState.player.health -= damage;
                    this.gameState.message = `💥 Enemy hit you for ${damage} damage!`;

                    if (this.gameState.player.health <= 0) {
                        this.gameState.message = '☠️ You died! Game Over!';
                    }
                }
            }
        });
    }

    attackNearestEnemy() {
        let nearest = null;
        let minDistance = Infinity;

        this.gameState.enemies.forEach(enemy => {
            const distance = Math.abs(enemy.x - this.gameState.player.x) + 
                           Math.abs(enemy.y - this.gameState.player.y);
            if (distance < minDistance && distance <= 2) {
                minDistance = distance;
                nearest = enemy;
            }
        });

        if (nearest) {
            const weaponDamage = this.gameState.equipment.weapon?.damage || 0;
            const baseDamage = 15 + weaponDamage;
            const damage = baseDamage + Math.floor(Math.random() * 10);
            nearest.health -= damage;
            this.gameState.message = `⚔️ Hit for ${damage} damage!`;

            if (nearest.health <= 0) {
                const index = this.gameState.enemies.indexOf(nearest);
                this.gameState.enemies.splice(index, 1);
                this.dropLoot(nearest.x, nearest.y);
                this.gameState.message = `💀 Enemy defeated!`;
            }
        } else {
            this.gameState.message = '🎯 No enemies nearby!';
        }

        this.updateStats();
    }

    dropLoot(x, y) {
        const rarities = [Rarity.COMMON, Rarity.COMMON, Rarity.UNCOMMON, Rarity.RARE];
        const lootCount = 2 + Math.floor(Math.random() * 2);
        const items = [];

        for (let i = 0; i < lootCount; i++) {
            const rarity = rarities[Math.floor(Math.random() * rarities.length)];
            const lootList = Object.values(LOOT_TYPES).filter(l => l.rarity === rarity);
            const loot = lootList[Math.floor(Math.random() * lootList.length)];
            items.push({ ...loot });
        }

        this.gameState.loot.push({ x, y, items });
    }

    pickupNearbyLoot() {
        for (let i = this.gameState.loot.length - 1; i >= 0; i--) {
            const loot = this.gameState.loot[i];
            const distance = Math.abs(loot.x - this.gameState.player.x) + 
                           Math.abs(loot.y - this.gameState.player.y);

            if (distance <= 2) {
                loot.items.forEach(item => {
                    this.addToInventory(item);
                    this.gameState.pendingLoot.push(item);
                });

                this.gameState.loot.splice(i, 1);
                this.showLootModal();
                return;
            }
        }

        this.gameState.message = '📦 No loot nearby!';
    }

    addToInventory(item) {
        const existing = this.gameState.inventory.find(i => i.id === item.id);

        if (existing) {
            existing.quantity += item.quantity;
        } else {
            this.gameState.inventory.push({ ...item });
        }
    }

    removeFromInventory(itemId, quantity) {
        const item = this.gameState.inventory.find(i => i.id === itemId);

        if (!item || item.quantity < quantity) return false;

        item.quantity -= quantity;
        if (item.quantity === 0) {
            const index = this.gameState.inventory.indexOf(item);
            this.gameState.inventory.splice(index, 1);
        }

        return true;
    }

    showInventory() {
        const modal = document.getElementById('inventoryModal');
        const inventoryDiv = document.getElementById('inventory');
        const weaponSlot = document.getElementById('weaponSlot');
        const armorSlot = document.getElementById('armorSlot');

        inventoryDiv.innerHTML = '';
        this.gameState.inventory.forEach(item => {
            const div = document.createElement('div');
            div.className = 'inventory-item';
            div.innerHTML = `
                <div class="item-name">${item.name}</div>
                <div class="item-count">x${item.quantity}</div>
                <div class="item-rarity rarity-${item.rarity}">${item.rarity}</div>
            `;

            if (item.type === 'weapon' || item.type === 'armor') {
                div.style.cursor = 'pointer';
                div.addEventListener('click', () => this.equipItem(item));
            }

            inventoryDiv.appendChild(div);
        });

        weaponSlot.textContent = this.gameState.equipment.weapon?.name || 'None';
        armorSlot.textContent = this.gameState.equipment.armor?.name || 'None';

        modal.classList.add('show');
    }

    equipItem(item) {
        if (item.type === 'weapon') {
            this.gameState.equipment.weapon = item;
            this.gameState.message = `⚔️ Equipped ${item.name}!`;
        } else if (item.type === 'armor') {
            this.gameState.equipment.armor = item;
            this.gameState.message = `🛡️ Equipped ${item.name}!`;
        }
    }

    showCrafting() {
        const modal = document.getElementById('craftingModal');
        const recipesDiv = document.getElementById('recipes');

        recipesDiv.innerHTML = '';
        RECIPES.forEach(recipe => {
            const canCraft = recipe.ingredients.every(ing => {
                const item = this.gameState.inventory.find(i => i.id === ing.itemId);
                return item && item.quantity >= ing.quantity;
            });

            const recipeEl = document.createElement('div');
            recipeEl.className = 'recipe';

            const ingredientsList = recipe.ingredients
                .map(ing => {
                    const item = LOOT_TYPES[ing.itemId] || this.gameState.inventory.find(i => i.id === ing.itemId);
                    return `${item?.name} x${ing.quantity}`;
                })
                .join(', ');

            recipeEl.innerHTML = `
                <div class="recipe-header">
                    <span class="recipe-name">${recipe.name}</span>
                    <span class="recipe-result">→ ${recipe.result.name}</span>
                </div>
                <div class="recipe-ingredients">Requires: ${ingredientsList}</div>
                <button class="recipe-btn" ${!canCraft ? 'disabled' : ''}>
                    ${canCraft ? '✓ Craft' : '✗ Not enough items'}
                </button>
            `;

            if (canCraft) {
                recipeEl.querySelector('button').addEventListener('click', () => this.craft(recipe));
            }

            recipesDiv.appendChild(recipeEl);
        });

        modal.classList.add('show');
    }

    craft(recipe) {
        const canCraft = recipe.ingredients.every(ing => this.removeFromInventory(ing.itemId, ing.quantity));

        if (canCraft) {
            this.addToInventory(recipe.result);
            this.gameState.message = `🔨 Crafted ${recipe.result.name}!`;
            this.showCrafting();
        }
    }

    showLootModal() {
        const modal = document.getElementById('lootModal');
        const lootList = document.getElementById('lootList');

        lootList.innerHTML = '';
        this.gameState.pendingLoot.forEach(item => {
            const div = document.createElement('div');
            div.className = 'loot-item';
            div.innerHTML = `
                <div class="loot-item-name">${item.name}</div>
                <div class="loot-item-qty">x${item.quantity}</div>
            `;
            lootList.appendChild(div);
        });

        const collectBtn = document.getElementById('collectLootBtn');
        collectBtn.onclick = () => {
            this.gameState.pendingLoot = [];
            modal.classList.remove('show');
        };

        modal.classList.add('show');
    }

    hideModal(id) {
        document.getElementById(id).classList.remove('show');
    }

    nextFloor() {
        if (this.gameState.enemies.length > 0) {
            this.gameState.message = '⚔️ Defeat all enemies first!';
            return;
        }

        this.gameState.floorLevel++;
        this.gameState.player.x = 8;
        this.gameState.player.y = 8;
        this.gameState.message = `🏃 Moving to Floor ${this.gameState.floorLevel}...`;
        this.generateRoom();
    }

    updateStats() {
        document.getElementById('floorLevel').textContent = String(this.gameState.floorLevel);
        document.getElementById('health').textContent = `${this.gameState.player.health}/${this.gameState.player.maxHealth}`;
        document.getElementById('enemyCount').textContent = String(this.gameState.enemies.length);
        document.getElementById('message').textContent = this.gameState.message;
    }

    draw() {
        this.ctx.fillStyle = '#0a0a0f';
        this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Draw grid
        this.ctx.strokeStyle = 'rgba(255, 107, 107, 0.1)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= GRID_WIDTH; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * TILE_SIZE, 0);
            this.ctx.lineTo(i * TILE_SIZE, CANVAS_HEIGHT);
            this.ctx.stroke();
        }
        for (let i = 0; i <= GRID_HEIGHT; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * TILE_SIZE);
            this.ctx.lineTo(CANVAS_WIDTH, i * TILE_SIZE);
            this.ctx.stroke();
        }

        // Draw walls
        this.gameState.walls.forEach(wall => this.drawTile(wall.x, wall.y, '#666', '🧱'));

        // Draw loot
        this.gameState.loot.forEach(loot => {
            this.drawTile(loot.x, loot.y, '#ffd700', '💰');
        });

        // Draw enemies
        this.gameState.enemies.forEach(enemy => {
            this.drawTile(enemy.x, enemy.y, '#ff6b6b', '👹');
            this.drawHealthBar(enemy.x, enemy.y, enemy.health, enemy.maxHealth);
        });

        // Draw player
        this.drawTile(this.gameState.player.x, this.gameState.player.y, '#4ecdc4', '🧙');
        this.drawHealthBar(this.gameState.player.x, this.gameState.player.y, 
                          this.gameState.player.health, this.gameState.player.maxHealth);
    }

    drawTile(x, y, color, emoji) {
        const pixelX = x * TILE_SIZE;
        const pixelY = y * TILE_SIZE;

        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = 0.3;
        this.ctx.fillRect(pixelX, pixelY, TILE_SIZE, TILE_SIZE);
        this.ctx.globalAlpha = 1.0;

        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pixelX, pixelY, TILE_SIZE, TILE_SIZE);

        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(emoji, pixelX + TILE_SIZE / 2, pixelY + TILE_SIZE / 2);
    }

    drawHealthBar(x, y, health, maxHealth) {
        const pixelX = x * TILE_SIZE + 2;
        const pixelY = y * TILE_SIZE + 2;
        const barWidth = TILE_SIZE - 4;
        const barHeight = 4;

        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(pixelX, pixelY, barWidth, barHeight);

        const healthPercent = Math.max(0, health / maxHealth);
        const healthColor = healthPercent > 0.5 ? '#4ecdc4' : healthPercent > 0.25 ? '#ffd700' : '#ff6b6b';
        this.ctx.fillStyle = healthColor;
        this.ctx.fillRect(pixelX, pixelY, barWidth * healthPercent, barHeight);
    }

    gameLoop = () => {
        this.draw();
        requestAnimationFrame(this.gameLoop);
    }
}

// Start game
document.addEventListener('DOMContentLoaded', () => {
    new DungeonGame();
});