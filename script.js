const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const crosshair = document.getElementById('crosshair');

let gameRunning = false;
let kills = 0;
let wave = 1;
let health = 100;
let ammo = 60;
let totalAmmo = 100;
let maxAmmo = 60;
let isReloading = false;

let monsters = [];
let bullets = [];
let particles = [];
let muzzleFlashes = [];
let clouds = [];

const monsterColors = [
    { body: '#ff6b6b', eyes: '#fff', horn: '#ff0000' },
    { body: '#4ecdc4', eyes: '#fff', horn: '#00d4ff' },
    { body: '#a29bfe', eyes: '#fff', horn: '#6c5ce7' },
    { body: '#55efc4', eyes: '#fff', horn: '#00b894' },
    { body: '#fd79a8', eyes: '#fff', horn: '#e84393' }
];

// Create clouds
for (let i = 0; i < 5; i++) {
    clouds.push({
        x: Math.random() * canvas.width,
        y: Math.random() * 200,
        width: 80 + Math.random() * 60,
        height: 40 + Math.random() * 20,
        speed: 0.2 + Math.random() * 0.3
    });
}

class Monster {
    constructor() {
        this.x = Math.random() * (canvas.width - 60) + 30;
        this.y = -80;
        this.width = 50;
        this.height = 70;
        this.speed = 0.5 + (wave * 0.2);
        this.hp = 2 + Math.floor(wave / 3);
        this.maxHp = this.hp;
        this.color = monsterColors[Math.floor(Math.random() * monsterColors.length)];
        this.bounce = 0;
        this.bounceSpeed = 0.1;
    }

    update() {
        this.y += this.speed;
        this.bounce += this.bounceSpeed;
    }

    draw() {
        const bounceOffset = Math.sin(this.bounce) * 5;
        
        // Monster body
        ctx.fillStyle = this.color.body;
        ctx.beginPath();
        ctx.ellipse(this.x + this.width / 2, this.y + 40 + bounceOffset, 
                   this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Monster head
        ctx.fillStyle = this.color.body;
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + 20 + bounceOffset, 20, 0, Math.PI * 2);
        ctx.fill();

        // Horns
        ctx.fillStyle = this.color.horn;
        ctx.beginPath();
        ctx.moveTo(this.x + 15, this.y + 15 + bounceOffset);
        ctx.lineTo(this.x + 10, this.y + bounceOffset);
        ctx.lineTo(this.x + 20, this.y + 10 + bounceOffset);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(this.x + 35, this.y + 15 + bounceOffset);
        ctx.lineTo(this.x + 40, this.y + bounceOffset);
        ctx.lineTo(this.x + 30, this.y + 10 + bounceOffset);
        ctx.fill();

        // Eyes
        ctx.fillStyle = this.color.eyes;
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 8, this.y + 18 + bounceOffset, 6, 0, Math.PI * 2);
        ctx.arc(this.x + this.width / 2 + 8, this.y + 18 + bounceOffset, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 8, this.y + 18 + bounceOffset, 3, 0, Math.PI * 2);
        ctx.arc(this.x + this.width / 2 + 8, this.y + 18 + bounceOffset, 3, 0, Math.PI * 2);
        ctx.fill();

        // Mouth
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + 22 + bounceOffset, 8, 0, Math.PI);
        ctx.stroke();

        // Arms
        ctx.fillStyle = this.color.body;
        ctx.beginPath();
        ctx.ellipse(this.x + 5, this.y + 35 + bounceOffset, 8, 15, -0.3, 0, Math.PI * 2);
        ctx.ellipse(this.x + 45, this.y + 35 + bounceOffset, 8, 15, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // HP bar
        if (this.hp < this.maxHp) {
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(this.x, this.y - 15, this.width, 6);
            ctx.fillStyle = '#55efc4';
            ctx.fillRect(this.x, this.y - 15, this.width * (this.hp / this.maxHp), 6);
        }
    }
}

class Bullet {
    constructor(x, y, targetX, targetY) {
        this.x = x;
        this.y = y;
        const angle = Math.atan2(targetY - y, targetX - x);
        this.vx = Math.cos(angle) * 15;
        this.vy = Math.sin(angle) * 15;
        this.size = 5;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    draw() {
        ctx.fillStyle = '#ffd93d';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ffd93d';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffb347';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size + 2, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawCloud(cloud) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.height / 2, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width / 3, cloud.y - cloud.height / 3, cloud.height / 2, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width * 2 / 3, cloud.y - cloud.height / 4, cloud.height / 2, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width, cloud.y, cloud.height / 2, 0, Math.PI * 2);
    ctx.fill();
}

function spawnMonsters() {
    const count = 3 + wave;
    for (let i = 0; i < count; i++) {
        setTimeout(() => {
            if (gameRunning) monsters.push(new Monster());
        }, i * 1000);
    }
}

function shoot(mouseX, mouseY) {
    if (!gameRunning || ammo <= 0 || isReloading) return;

    ammo--;
    document.getElementById('ammo').textContent = ammo;

    const rect = canvas.getBoundingClientRect();
    const x = mouseX - rect.left;
    const y = mouseY - rect.top;

    bullets.push(new Bullet(canvas.width / 2, canvas.height - 50, x, y));

    muzzleFlashes.push({
        x: canvas.width / 2,
        y: canvas.height - 50,
        frame: 0
    });

    if (ammo === 0) {
        document.getElementById('reloadText').style.display = 'block';
    }
}

function reload() {
    if (isReloading || ammo === maxAmmo || totalAmmo === 0) return;

    isReloading = true;
    document.getElementById('reloadText').style.display = 'none';

    setTimeout(() => {
        const needed = maxAmmo - ammo;
        const toReload = Math.min(needed, totalAmmo);
        ammo += toReload;
        totalAmmo -= toReload;

        document.getElementById('ammo').textContent = ammo;
        document.getElementById('totalAmmo').textContent = totalAmmo;
        isReloading = false;
    }, 1500);
}

function createParticles(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            size: 3 + Math.random() * 5,
            color: color,
            life: 30
        });
    }
}

function updateGame() {
    if (!gameRunning) return;

    // Draw sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87ceeb');
    gradient.addColorStop(1, '#98d8e8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Update and draw clouds
    clouds.forEach(cloud => {
        cloud.x += cloud.speed;
        if (cloud.x > canvas.width + cloud.width) {
            cloud.x = -cloud.width;
        }
        drawCloud(cloud);
    });

    // Draw ground
    ctx.fillStyle = '#95e1d3';
    ctx.fillRect(0, canvas.height - 100, canvas.width, 100);
    
    // Ground details
    ctx.fillStyle = '#7ecab8';
    for (let i = 0; i < canvas.width; i += 50) {
        ctx.fillRect(i, canvas.height - 100, 30, 5);
    }

    // Update and draw particles
    particles.forEach((particle, i) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life--;
        
        if (particle.life <= 0) {
            particles.splice(i, 1);
        } else {
            ctx.fillStyle = particle.color;
            ctx.globalAlpha = particle.life / 30;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    });

    // Update and draw monsters
    monsters.forEach((monster, mi) => {
        monster.update();
        monster.draw();

        if (monster.y > canvas.height - 100) {
            monsters.splice(mi, 1);
            health -= 10;
            document.getElementById('health').textContent = health;
            if (health <= 0) endGame();
        }
    });

    // Update and draw bullets
    bullets.forEach((bullet, bi) => {
        bullet.update();
        bullet.draw();

        if (bullet.x < 0 || bullet.x > canvas.width || bullet.y < 0 || bullet.y > canvas.height) {
            bullets.splice(bi, 1);
            return;
        }

        monsters.forEach((monster, mi) => {
            if (bullet.x > monster.x && bullet.x < monster.x + monster.width &&
                bullet.y > monster.y && bullet.y < monster.y + monster.height) {
                
                monster.hp--;
                bullets.splice(bi, 1);

                createParticles(bullet.x, bullet.y, monster.color.body);

                if (monster.hp <= 0) {
                    monsters.splice(mi, 1);
                    kills++;
                    document.getElementById('kills').textContent = kills;

                    createParticles(monster.x + monster.width / 2, 
                                  monster.y + monster.height / 2, 
                                  monster.color.body);
                }
            }
        });
    });

    // Draw muzzle flashes
    muzzleFlashes.forEach((flash, i) => {
        flash.frame++;
        if (flash.frame > 3) {
            muzzleFlashes.splice(i, 1);
        } else {
            ctx.fillStyle = `rgba(255, 217, 61, ${1 - flash.frame / 3})`;
            ctx.beginPath();
            ctx.arc(flash.x, flash.y, 25 - flash.frame * 6, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // Draw player cannon
    ctx.fillStyle = '#764ba2';
    ctx.fillRect(canvas.width / 2 - 20, canvas.height - 70, 40, 60);
    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(canvas.width / 2 - 15, canvas.height - 80, 30, 25);
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height - 60, 15, 0, Math.PI * 2);
    ctx.fill();

    // Check if wave complete
    if (monsters.length === 0 && gameRunning) {
        wave++;
        document.getElementById('wave').textContent = wave;
        showWaveWarning();
        setTimeout(spawnMonsters, 2000);
    }

    requestAnimationFrame(updateGame);
}

function showWaveWarning() {
    const warning = document.getElementById('waveWarning');
    warning.textContent = `LEVEL ${wave}`;
    warning.style.animation = 'waveAnim 2s';
    setTimeout(() => {
        warning.style.animation = '';
    }, 2000);
}

function startGame() {
    document.getElementById('startScreen').style.display = 'none';
    resetGame();
    gameRunning = true;
    spawnMonsters();
    updateGame();
}

function resetGame() {
    kills = 0;
    wave = 1;
    health = 100;
    ammo = 60;
    totalAmmo = 100;
    monsters = [];
    bullets = [];
    particles = [];
    muzzleFlashes = [];
    document.getElementById('kills').textContent = kills;
    document.getElementById('wave').textContent = wave;
    document.getElementById('health').textContent = health;
    document.getElementById('ammo').textContent = ammo;
    document.getElementById('totalAmmo').textContent = totalAmmo;
    document.getElementById('reloadText').style.display = 'none';
}

function endGame() {
    gameRunning = false;
    document.getElementById('finalKills').textContent = kills;
    document.getElementById('finalWave').textContent = wave;
    document.getElementById('gameOverScreen').style.display = 'block';
}

function restartGame() {
    document.getElementById('gameOverScreen').style.display = 'none';
    resetGame();
    gameRunning = true;
    spawnMonsters();
    updateGame();
}

// Mouse controls
canvas.addEventListener('mousemove', (e) => {
    crosshair.style.left = e.clientX + 'px';
    crosshair.style.top = e.clientY + 'px';
});

canvas.addEventListener('click', (e) => {
    shoot(e.clientX, e.clientY);
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        reload();
    }
});

// Initial draw
const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
gradient.addColorStop(0, '#87ceeb');
gradient.addColorStop(1, '#98d8e8');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, canvas.width, canvas.height);