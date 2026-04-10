window.GameScene = class extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.cards = [];
        this.activeTrainings = new Map();
        this.collectibles = [];
        this.boostMultiplier = 1;
        this.boostEndTime = 0;
        this.level = 1;
        this.upgrades = {};
        this.particles = [];
    }

    preload() {
        // No assets to preload, using emoji fonts
    }

    create() {
        this.cameras.main.setBackgroundColor('#0d0d0d');
        
        // Game dimensions
        this.gameWidth = 390;
        this.gameHeight = 844;
        this.playAreaY = 70;
        this.playAreaHeight = 634;
        
        // Setup event listeners
        window.GameBus.on('boost-activated', this.applyBoost, this);
        window.GameBus.on('upgrade-purchased', this.onUpgradePurchased, this);
        window.GameBus.on('game-state-update', this.onGameStateUpdate, this);
        
        // Create animated particles
        this.createParticles();
        
        // Create card grid
        this.createCardGrid();
        
        // Create coach character
        this.createCoach();
        
        // Setup input handlers
        this.input.on('pointerdown', this.onTapScene, this);
        
        // Start background animation
        this.time.addEvent({
            delay: 50,
            callback: this.updateParticles,
            callbackScope: this,
            loop: true
        });
        
        // Level 1 background
        this.updateBackground();
    }
    
    createParticles() {
        for (let i = 0; i < 50; i++) {
            const particle = this.add.circle(
                Phaser.Math.Between(0, this.gameWidth),
                Phaser.Math.Between(this.playAreaY, this.playAreaY + this.playAreaHeight),
                2,
                0xffffff,
                0.3
            );
            particle.alpha = Phaser.Math.FloatBetween(0.1, 0.5);
            particle.speed = Phaser.Math.FloatBetween(0.2, 1);
            this.particles.push(particle);
        }
    }
    
    updateParticles() {
        this.particles.forEach(particle => {
            particle.y -= particle.speed;
            if (particle.y < this.playAreaY) {
                particle.y = this.playAreaY + this.playAreaHeight;
                particle.x = Phaser.Math.Between(0, this.gameWidth);
            }
        });
    }
    
    createCardGrid() {
        const sections = window.GAME_DATA.sections;
        const cardWidth = (this.gameWidth - 30) / 2; // 10px gaps on sides + 10px between
        const cardHeight = (this.playAreaHeight - 40) / 3;
        const startX = 10;
        const startY = this.playAreaY + 10;
        
        for (let i = 0; i < sections.length && i < 6; i++) {
            const row = Math.floor(i / 2);
            const col = i % 2;
            const x = startX + col * (cardWidth + 10);
            const y = startY + row * (cardHeight + 10);
            
            const card = this.createCard(x, y, cardWidth, cardHeight, sections[i]);
            this.cards.push(card);
        }
    }
    
    createCard(x, y, width, height, section) {
        const card = {
            x, y, width, height,
            sectionId: section.id,
            color: section.color,
            name: section.name,
            points: section.points,
            cycleMs: section.cycleMs,
            isTraining: false,
            progress: 0,
            progressBar: null,
            trainingEmoji: null,
            doubleSpeedEnd: 0,
            currentEmoji: null
        };
        
        // Card background
        const bg = this.add.rectangle(x, y, width, height, 0x1a1a1a, 0.9);
        bg.setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(card.color).color, 0.8);
        bg.setInteractive({ useHandCursor: true });
        
        // Section emoji
        const emoji = this.add.text(x, y - 40, section.emoji, {
            fontSize: '48px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        
        // Section name
        const nameText = this.add.text(x, y + 40, card.name, {
            fontSize: '14px',
            fontFamily: 'Arial',
            fill: '#ffffff',
            fontWeight: 'bold'
        }).setOrigin(0.5);
        
        // Progress bar background
        const progressBg = this.add.rectangle(x, y + 65, width - 20, 8, 0x333333);
        const progressFill = this.add.rectangle(x - (width - 20)/2, y + 65, 0, 6, 0x4CAF50);
        
        card.progressBar = { bg: progressBg, fill: progressFill, maxWidth: width - 20 };
        card.objects = { bg, emoji, nameText };
        
        // Card interactions
        bg.on('pointerdown', (pointer) => {
            if (pointer.deltaTime < 300) {
                this.onCardTap(card);
            }
        });
        
        bg.on('pointerup', (pointer) => {
            if (pointer.deltaTime < 300) {
                // Single tap handled in pointerdown with deltaTime check
            }
        });
        
        // Double tap detection
        bg.on('pointerup', (pointer) => {
            if (pointer.getClickCount() === 2) {
                this.onCardDoubleTap(card);
            }
        });
        
        return card;
    }
    
    onCardTap(card) {
        window.GameBus.emit('section-tapped', { sectionId: card.sectionId });
        
        if (!card.isTraining) {
            this.startTraining(card);
        }
    }
    
    onCardDoubleTap(card) {
        const now = Date.now();
        card.doubleSpeedEnd = now + 3000;
        
        // Visual feedback
        const flash = this.add.rectangle(card.x, card.y, card.width, card.height, 0xffff00, 0.5);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            duration: 300,
            onComplete: () => flash.destroy()
        });
    }
    
    startTraining(card) {
        card.isTraining = true;
        card.startTime = Date.now();
        card.progress = 0;
        
        // Update progress bar
        card.progressBar.fill.width = 0;
        
        // Show training emoji
        const student = this.getStudentForLevel();
        card.trainingEmoji = this.add.text(card.x, card.y - 80, student.emoji, {
            fontSize: '40px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        
        // Bounce animation
        this.tweens.add({
            targets: card.trainingEmoji,
            y: card.y - 90,
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Progress update interval
        const updateInterval = this.time.addEvent({
            delay: 50,
            callback: () => this.updateTraining(card),
            callbackScope: this,
            repeat: Math.floor(card.cycleMs / 50)
        });
        
        card.updateTimer = updateInterval;
        
        // Completion timer
        card.completeTimer = this.time.delayedCall(card.cycleMs, () => this.completeTraining(card), [], this);
    }
    
    updateTraining(card) {
        if (!card.isTraining) return;
        
        const elapsed = Date.now() - card.startTime;
        let duration = card.cycleMs;
        
        // Apply double speed if active
        if (Date.now() < card.doubleSpeedEnd) {
            duration = card.cycleMs / 2;
        }
        
        const progress = Math.min(1, elapsed / duration);
        card.progress = progress;
        card.progressBar.fill.width = card.progressBar.maxWidth * progress;
        
        // Glow effect on active card
        if (!card.glowTween) {
            card.objects.bg.setStrokeStyle(4, Phaser.Display.Color.HexStringToColor('#C8E600').color, 1);
            card.glowTween = this.tweens.add({
                targets: card.objects.bg,
                scale: 1.02,
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }
    }
    
    completeTraining(card) {
        if (!card.isTraining) return;
        
        // Clean up training
        card.isTraining = false;
        if (card.trainingEmoji) card.trainingEmoji.destroy();
        if (card.updateTimer) card.updateTimer.remove();
        if (card.glowTween) card.glowTween.stop();
        card.objects.bg.setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(card.color).color, 0.8);
        card.objects.bg.setScale(1);
        
        // Calculate points with boost
        let points = card.points;
        if (Date.now() < this.boostEndTime) {
            points *= this.boostMultiplier;
        }
        
        // Create collectible
        this.createCollectible(card, points);
    }
    
    createCollectible(card, points) {
        const collectible = {
            card: card,
            points: Math.floor(points),
            x: card.x,
            y: card.y - 60,
            sprite: null,
            tapped: false
        };
        
        // Create collectible sprite
        const graphics = this.add.graphics();
        graphics.fillStyle(0xffdd00, 1);
        graphics.fillCircle(0, 0, 20);
        graphics.fillStyle(0xffaa00, 1);
        graphics.fillCircle(0, 0, 15);
        
        const star = this.add.text(0, 0, '⭐', {
            fontSize: '24px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        
        const container = this.add.container(card.x, card.y - 60, [graphics, star]);
        collectible.sprite = container;
        
        // Float up animation
        this.tweens.add({
            targets: container,
            y: card.y - 120,
            duration: 1000,
            ease: 'Quad.easeOut',
            onComplete: () => {
                if (!collectible.tapped) {
                    // Fade out after 5 seconds if not tapped
                    this.tweens.add({
                        targets: container,
                        alpha: 0,
                        duration: 500,
                        onComplete: () => container.destroy()
                    });
                }
            }
        });
        
        // Pulse animation
        this.tweens.add({
            targets: container,
            scaleX: 1.1,
            scaleY: 1.1,
            duration: 300,
            yoyo: true,
            repeat: -1
        });
        
        // Make interactive
        container.setSize(40, 40);
        container.setInteractive({ useHandCursor: true });
        container.on('pointerdown', () => {
            if (!collectible.tapped) {
                collectible.tapped = true;
                this.collectPoints(collectible);
            }
        });
        
        this.collectibles.push(collectible);
    }
    
    collectPoints(collectible) {
        // Remove from array
        const index = this.collectibles.indexOf(collectible);
        if (index > -1) this.collectibles.splice(index, 1);
        
        // Show points text
        const pointsText = this.add.text(collectible.x, collectible.y, `+${collectible.points}`, {
            fontSize: '24px',
            fontFamily: 'Arial',
            fill: '#C8E600',
            fontWeight: 'bold',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);
        
        this.tweens.add({
            targets: pointsText,
            y: collectible.y - 50,
            alpha: 0,
            duration: 1000,
            onComplete: () => pointsText.destroy()
        });
        
        // Emit points earned
        window.GameBus.emit('points-earned', {
            amount: collectible.points,
            sectionId: collectible.card.sectionId
        });
        
        // Destroy collectible
        collectible.sprite.destroy();
    }
    
    getStudentForLevel() {
        if (this.level >= 5) {
            const rand = Math.random();
            if (rand < 0.7) return { emoji: '🏃', name: 'athlete', multiplier: 1 };
            if (rand < 0.9) return { emoji: '🏆', name: 'champion', multiplier: 2 };
            return { emoji: '🧒', name: 'newbie', multiplier: 0.5 };
        } else if (this.level >= 3) {
            const rand = Math.random();
            if (rand < 0.6) return { emoji: '🏃', name: 'athlete', multiplier: 1 };
            return { emoji: '🧒', name: 'newbie', multiplier: 0.5 };
        } else {
            return { emoji: '🧒', name: 'newbie', multiplier: 0.5 };
        }
    }
    
    createCoach() {
        this.coach = this.add.text(this.gameWidth - 60, this.gameHeight - 60, '🧔', {
            fontSize: '64px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        
        this.coach.setInteractive({ useHandCursor: true });
        
        // Wave animation
        this.tweens.add({
            targets: this.coach,
            angle: { from: -10, to: 10 },
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        this.coach.on('pointerdown', () => {
            const phrases = [
                'Отличная работа! 💪',
                'Так держать! 🎯',
                'Ты лучший! ⭐',
                'Продолжай в том же духе! 🚀',
                'Великолепно! 🎉'
            ];
            const phrase = phrases[Math.floor(Math.random() * phrases.length)];
            
            const text = this.add.text(this.coach.x, this.coach.y - 50, phrase, {
                fontSize: '16px',
                fontFamily: 'Arial',
                fill: '#C8E600',
                backgroundColor: '#000000',
                padding: { x: 10, y: 5 },
                align: 'center'
            }).setOrigin(0.5);
            
            this.tweens.add({
                targets: text,
                y: this.coach.y - 100,
                alpha: 0,
                duration: 2000,
                onComplete: () => text.destroy()
            });
        });
    }
    
    onTapScene(pointer) {
        // Check if tapping on card or collectible
        let hitCard = false;
        for (const card of this.cards) {
            if (pointer.x >= card.x - card.width/2 && pointer.x <= card.x + card.width/2 &&
                pointer.y >= card.y - card.height/2 && pointer.y <= card.y + card.height/2) {
                hitCard = true;
                break;
            }
        }
        
        for (const collectible of this.collectibles) {
            const bounds = collectible.sprite.getBounds();
            if (pointer.x >= bounds.x && pointer.x <= bounds.x + bounds.width &&
                pointer.y >= bounds.y && pointer.y <= bounds.y + bounds.height) {
                hitCard = true;
                break;
            }
        }
        
        if (!hitCard) {
            // Show +1 pop text
            const popText = this.add.text(pointer.x, pointer.y, '+1', {
                fontSize: '20px',
                fontFamily: 'Arial',
                fill: '#C8E600',
                fontWeight: 'bold'
            }).setOrigin(0.5);
            
            this.tweens.add({
                targets: popText,
                y: pointer.y - 50,
                alpha: 0,
                duration: 1000,
                onComplete: () => popText.destroy()
            });
        }
    }
    
    applyBoost(data) {
        this.boostMultiplier = data.multiplier;
        this.boostEndTime = Date.now() + data.durationMs;
        
        // Visual feedback
        const flash = this.add.rectangle(this.gameWidth/2, this.gameHeight/2, this.gameWidth, this.gameHeight, 0xffdd00, 0.3);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            duration: 500,
            onComplete: () => flash.destroy()
        });
    }
    
    onUpgradePurchased(data) {
        this.upgrades[data.upgradeId] = true;
        
        // Visual effect: screen ripple
        const ripple = this.add.circle(this.gameWidth/2, this.gameHeight/2, 10, 0xffffff, 0.8);
        this.tweens.add({
            targets: ripple,
            radius: 200,
            alpha: 0,
            duration: 800,
            onComplete: () => ripple.destroy()
        });
    }
    
    onGameStateUpdate(data) {
        if (data.level && data.level !== this.level) {
            this.levelUp(data.level);
        }
        this.upgrades = { ...this.upgrades, ...data.upgrades };
    }
    
    levelUp(newLevel) {
        this.level = newLevel;
        this.updateBackground();
        
        // Full screen flash
        const flash = this.add.rectangle(this.gameWidth/2, this.gameHeight/2, this.gameWidth, this.gameHeight, 0xffffff, 0.8);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            duration: 300,
            onComplete: () => flash.destroy()
        });
        
        // Level up text
        const levelText = this.add.text(this.gameWidth/2, this.gameHeight/2, `УРОВЕНЬ ${newLevel}!`, {
            fontSize: '48px',
            fontFamily: 'Russo One, Arial',
            fill: '#C8E600',
            stroke: '#000000',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5);
        
        this.tweens.add({
            targets: levelText,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 500,
            yoyo: true,
            onComplete: () => {
                this.tweens.add({
                    targets: levelText,
                    alpha: 0,
                    duration: 500,
                    onComplete: () => levelText.destroy()
                });
            }
        });
        
        // Celebrate with confetti effect
        for (let i = 0; i < 30; i++) {
            const confetti = this.add.rectangle(
                Phaser.Math.Between(0, this.gameWidth),
                this.playAreaY,
                4,
                8,
                Phaser.Math.Between(0xffffff, 0xffdd00)
            );
            
            this.tweens.add({
                targets: confetti,
                y: this.playAreaY + this.playAreaHeight,
                x: confetti.x + Phaser.Math.Between(-50, 50),
                rotation: Phaser.Math.Between(0, 360),
                duration: Phaser.Math.Between(1000, 2000),
                onComplete: () => confetti.destroy()
            });
        }
    }
    
    updateBackground() {
        let bgColor;
        if (this.level >= 20) {
            bgColor = '#1a0033';
        } else if (this.level >= 10) {
            bgColor = '#1a0a2e';
        } else if (this.level >= 5) {
            bgColor = '#0f0f1a';
        } else {
            bgColor = '#0d0d0d';
        }
        
        this.cameras.main.setBackgroundColor(bgColor);
        
        // Update particle colors for vibrancy
        this.particles.forEach(particle => {
            if (this.level >= 10) {
                particle.setFillStyle(0x9966ff, particle.alpha);
            } else if (this.level >= 5) {
                particle.setFillStyle(0x66ff66, particle.alpha);
            } else {
                particle.setFillStyle(0xffffff, particle.alpha);
            }
        });
    }
    
    update() {
        // Update progress bars for active trainings
        for (const card of this.cards) {
            if (card.isTraining) {
                let duration = card.cycleMs;
                if (Date.now() < card.doubleSpeedEnd) {
                    duration = card.cycleMs / 2;
                }
                const elapsed = Date.now() - card.startTime;
                const progress = Math.min(1, elapsed / duration);
                if (progress !== card.progress) {
                    card.progress = progress;
                    card.progressBar.fill.width = card.progressBar.maxWidth * progress;
                }
            }
        }
    }
}