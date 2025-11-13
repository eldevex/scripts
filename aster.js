(function(window) {
    var JSONP = (function(){ /* ... (оставляем без изменений) ... */ })();
    var CORS = { /* ... (оставляем без изменений) ... */ };
    function getGlobalNamespace(){ return window && window.INSTALL_SCOPE ? window.INSTALL_SCOPE : window; }
    var Class = function(methods){ /* ... (оставляем без изменений) ... */ };
    var Vector = new Class({ /* ... (оставляем без изменений) ... */ });
    var Rect = new Class({ /* ... (оставляем без изменений) ... */ });
    var Fx = new Class({ /* ... (оставляем без изменений) ... */ });
    var Tween = { /* ... (оставляем без изменений) ... */ };
    var GameGlobals = { FPS:60, useAnimationFrame:false, boids:{flockRadius:400,size:100}, path:function(){return"https://kickassapp.com/"+Array.prototype.slice.call(arguments).join("");}, hasCanvas:(typeof document.createElement('canvas').getContext!=='undefined'), bulletColor:'black' };
    window.GameGlobals = GameGlobals;

    // === УТИЛИТЫ ===
    if(!Array.prototype.indexOf){ /* ... (оставляем) ... */ }
    function now(){return(new Date()).getTime();}
    function bind(bound,func){return function(){return func.apply(bound,arguments);};}
    function each(arr,func,bindObject){ /* ... (оставляем) ... */ }
    function addEvent(obj,type,fn){ /* ... (оставляем) ... */ }
    function removeEvent(obj,type,fn){ /* ... (оставляем) ... */ }
    function stopEvent(e){ /* ... (оставляем) ... */ }
    function elementIsContainedIn(element1,element2){ /* ... (оставляем) ... */ }
    function code(name){ /* ... (оставляем) ... */ }
    function random(min,max){return Math.floor(Math.random()*(max-min+1)+min);}
    function getRect(element){ /* ... (оставляем) ... */ }
    function getCompatElement(){ /* ... (оставляем) ... */ }
    function getScrollSize(){ /* ... (оставляем) ... */ }
    function getStyle(element,prop){ /* ... (оставляем) ... */ }
    function setStyles(element,props){ /* ... (оставляем) ... */ }
    function hasClass(ele,cls){ /* ... (оставляем) ... */ }
    function addClass(ele,cls){ /* ... (оставляем) ... */ }
    function removeClass(ele,cls){ /* ... (оставляем) ... */ }
    function cloneElement(element){ /* ... (оставляем) ... */ }
    function newElement(tag,props){ /* ... (оставляем) ... */ }
    var requestAnimFrame = (function(){ /* ... (оставляем) ... */ })();
    function delay(d,func,bound){return setTimeout(bind(bound,func),d);}

    // === ОСНОВНЫЕ КЛАССЫ ===
    var KickAss = new Class({ /* ... (весь оригинальный код KickAss) ... */ });

    // === АСТЕРОИД ===
    var Asteroid = new Class({
        Extends: Bullet,
        initialize: function(pos, dir, game) {
            this.parent(pos, dir);
            this.game = game;
            this.size = 40;
            this.rotation = 0;
            this.rotationSpeed = (Math.random() > 0.5 ? 1 : -1) * (Math.PI * 0.5 + Math.random() * 0.5);
            this.vel.setLength(random(50, 150));
            this.sheet = new Sheet(new Rect(pos.x, pos.y, this.size * 2, this.size * 2));
            this.draw();
        },
        draw: function() {
            var ctx = this.sheet.drawer.ctx;
            ctx.clearRect(0, 0, this.sheet.rect.size.width, this.sheet.rect.size.height);
            ctx.save();
            ctx.translate(this.size, this.size);
            ctx.rotate(this.rotation);

            var points = [];
            var num = random(8, 12);
            for (var i = 0; i < num; i++) {
                var a = i * Math.PI * 2 / num;
                var r = this.size * (0.6 + Math.random() * 0.4);
                points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
            }
            points.push(points[0]);

            ctx.fillStyle = '#8B4513';
            ctx.strokeStyle = '#654321';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (var i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#5C4033';
            for (var i = 0; i < 5; i++) {
                var cx = (Math.random() - 0.5) * this.size * 0.8;
                var cy = (Math.random() - 0.5) * this.size * 0.8;
                var cr = random(3, 8);
                ctx.beginPath();
                ctx.arc(cx, cy, cr, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        },
        update: function(tdelta) {
            this.pos.add(this.vel.mulNew(tdelta));
            this.rotation += this.rotationSpeed * tdelta;
            this.draw();
            this.sheet.setPosition(this.pos);
            this.wrapAround();
        },
        wrapAround: function() {
            var w = this.game.windowSize.width;
            var h = this.game.windowSize.height;
            var s = this.size;
            if (this.pos.x < -s) this.pos.x = w + s;
            if (this.pos.x > w + s) this.pos.x = -s;
            if (this.pos.y < -s) this.pos.y = h + s;
            if (this.pos.y > h + s) this.pos.y = -s;
        },
        destroy: function() {
            this.sheet.destroy();
        }
    });

    // === МЕНЕДЖЕР АСТЕРОИДОВ ===
    var AsteroidManager = new Class({
        initialize: function(game) {
            this.game = game;
            this.asteroids = [];
            this.spawnTimer = 0;
            this.spawnInterval = 3; // сек
        },
        update: function(tdelta) {
            this.spawnTimer -= tdelta;
            if (this.spawnTimer <= 0) {
                this.spawn();
                this.spawnTimer = this.spawnInterval + Math.random() * 2;
            }

            for (var i = this.asteroids.length - 1; i >= 0; i--) {
                var ast = this.asteroids[i];
                ast.update(tdelta);
                this.checkCollisions(ast, i);
            }
        },
        spawn: function() {
            var w = this.game.windowSize.width;
            var h = this.game.windowSize.height;
            var side = random(0, 3);
            var pos, dir;

            switch (side) {
                case 0: pos = new Vector(-60, random(60, h-60)); dir = new Vector(1, (Math.random()-0.5)*0.6).normalize(); break;
                case 1: pos = new Vector(w+60, random(60, h-60)); dir = new Vector(-1, (Math.random()-0.5)*0.6).normalize(); break;
                case 2: pos = new Vector(random(60, w-60), -60); dir = new Vector((Math.random()-0.5)*0.6, 1).normalize(); break;
                case 3: pos = new Vector(random(60, w-60), h+60); dir = new Vector((Math.random()-0.5)*0.6, -1).normalize(); break;
            }

            var ast = new Asteroid(pos, dir, this.game);
            this.asteroids.push(ast);
        },
        checkCollisions: function(ast, index) {
            var bullets = this.game.bulletManager.bullets;
            for (var key in bullets) {
                if (!bullets.hasOwnProperty(key)) continue;
                var list = bullets[key];
                for (var i = 0; i < list.length; i++) {
                    var b = list[i];
                    if (b.pos.distanceFrom(ast.pos) < 40) {
                        this.game.explosionManager.addExplosion(ast.pos);
                        this.game.menuManager.addPoints(250, ast.pos);
                        ast.destroy();
                        this.asteroids.splice(index, 1);
                        b.destroy();
                        list.splice(i, 1);
                        return;
                    }
                }
            }
        }
    });

    // === ПЕРЕОПРЕДЕЛЕНИЕ KickAss ===
    var OriginalKickAss = KickAss;
    KickAss = new Class({
        Extends: OriginalKickAss,
        initialize: function(options) {
            this.parent(options);
            this.asteroidManager = new AsteroidManager(this);
        },
        loop: function() {
            var currentTime = now();
            var tdelta = (currentTime - this.lastUpdate) / 1000;

            this.updateWindowInfo();
            for (var i = 0; i < this.players.length; i++) this.players[i].update(tdelta);
            this.bulletManager.update(tdelta);
            this.bombManager.update(tdelta);
            this.explosionManager.update(tdelta);
            this.ui.update(tdelta);
            if (this.statisticsManager) this.statisticsManager.update(tdelta);
            this.sessionManager.update(tdelta);

            // АСТЕРОИДЫ
            this.asteroidManager.update(tdelta);

            this.lastUpdate = currentTime;
            if (GameGlobals.useAnimationFrame) {
                requestAnimFrame(bind(this, this.loop));
            }
        },
        destroy: function() {
            if (this.asteroidManager) this.asteroidManager.asteroids.forEach(a => a.destroy());
            this.parent();
        }
    });

    // === ЗАПУСК ===
    var namespace = getGlobalNamespace();
    var initKickAss = function() {
        if (!namespace.KICKASSGAME) {
            namespace.KICKASSGAME = GameGlobals.kickass = new KickAss();
            namespace.KICKASSGAME.begin();
        } else {
            namespace.KICKASSGAME.addPlayer();
        }
    };

    if (namespace.LAZYLOAD_KICKASS) {
        window.startBrowserBlaster = initKickAss;
    } else {
        initKickAss();
    }

    function getAppContainerElement() {
        return namespace.KICKASS_CONTAINER_ELEMENT ? document.getElementById(namespace.KICKASS_CONTAINER_ELEMENT) : document.body;
    }
})(typeof exports != 'undefined' ? exports : window);
