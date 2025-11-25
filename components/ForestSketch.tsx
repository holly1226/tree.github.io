
import React, { useEffect, useRef } from 'react';
import { Emotion, Season, HandGesture, ForestState, HandInteraction } from '../types';
import { SEASON_COLORS, COLOR_PALETTES, FLOWER_COLORS, FRUIT_COLORS } from '../constants';

declare const p5: any;

interface ForestSketchProps {
  forestState: ForestState;
  handInteraction: HandInteraction;
  onCanvasReady: (p5Instance: any) => void;
}

const ForestSketch: React.FC<ForestSketchProps> = ({ forestState, handInteraction, onCanvasReady }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<any>(null);
  const stateRef = useRef(forestState);
  const handRef = useRef(handInteraction);
  
  // Sync refs
  useEffect(() => { stateRef.current = forestState; }, [forestState]);
  useEffect(() => { handRef.current = handInteraction; }, [handInteraction]);

  useEffect(() => {
    if (!containerRef.current) return;

    const sketch = (p: any) => {
      let trees: any[] = [];
      let particles: any[] = [];
      let groundLevel = 0;
      let handHoldTimer = 0;
      let lastHandPos = { x: 0, y: 0 };
      
      // Color Management for smooth transitions
      let currentBg = p.color(30, 40, 50);

      const CONFIG = {
        maxTrees: 12, 
        holdToPlantFrames: 15, // Fast planting
        nurtureDist: 200, 
      };

      class OrganicTree {
        x: number;
        y: number;
        age: number;
        maxAge: number;
        seed: number;
        scale: number;
        bloomProgress: number;
        fruitProgress: number;
        
        constructor(x: number, y: number) {
          this.x = x;
          this.y = y;
          this.age = 0;
          this.maxAge = 120; 
          this.seed = p.random(10000);
          this.scale = p.random(0.8, 1.4); // Varied heights
          this.bloomProgress = 0;
          this.fruitProgress = 0;
        }

        grow() {
          const state = stateRef.current;
          let speed = state.emotion === Emotion.HAPPY ? 1.0 : 0.5;
          if (state.season === Season.WINTER) speed *= 0.2;
          
          if (this.age < this.maxAge) {
            this.age += speed;
          } else {
             // Natural slow bloom
             if (state.season !== Season.WINTER && this.bloomProgress < 1) {
                this.bloomProgress += 0.002;
             }
          }
        }

        nurture() {
           // Magic growth acceleration
           this.age += 5;
           if (this.age >= this.maxAge) {
              this.bloomProgress += 0.05;
              if (this.bloomProgress >= 1) {
                 this.fruitProgress += 0.04;
              }
           }
        }

        display() {
          p.push();
          p.translate(this.x, this.y);
          p.scale(this.scale);
          p.randomSeed(this.seed);
          
          const growth = p.constrain(this.age / this.maxAge, 0, 1);
          const easedGrowth = this.easeOutElastic(growth);
          const size = 150 * easedGrowth;
          
          let alpha = 255;
          let trunkCol = p.color(60, 50, 40, alpha);

          // TRUNK (Organic Bezier)
          p.stroke(trunkCol);
          p.strokeWeight(size * 0.1);
          p.noFill();
          p.beginShape();
          p.vertex(0, 0);
          // Slight curve for organic look
          p.bezierVertex(
            p.random(-10, 10), -size * 0.3, 
            p.random(-20, 20), -size * 0.6, 
            0, -size
          );
          p.endShape();

          if (growth > 0.2) {
             p.translate(0, -size);
             this.drawBranch(size * 0.7, 0, stateRef.current.season, alpha);
          }
          p.pop();
        }

        easeOutElastic(x: number): number {
           const c4 = (2 * Math.PI) / 3;
           return x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
        }

        drawBranch(len: number, depth: number, season: Season, alpha: number) {
           if (len < 15 || depth > 4) {
              this.drawCanopy(len, season, alpha);
              return;
           }

           p.strokeWeight(len * 0.12);
           
           // Natural branching angle
           const angle = 0.5 + p.random(-0.1, 0.1);

           p.push();
           p.rotate(angle);
           p.line(0, 0, 0, -len);
           p.translate(0, -len);
           this.drawBranch(len * 0.75, depth+1, season, alpha);
           p.pop();

           p.push();
           p.rotate(-angle);
           p.line(0, 0, 0, -len);
           p.translate(0, -len);
           this.drawBranch(len * 0.75, depth+1, season, alpha);
           p.pop();
        }

        drawCanopy(len: number, season: Season, alpha: number) {
           if (this.age < this.maxAge * 0.3) return;
           
           const palette = SEASON_COLORS[season];
           const colStr = palette[p.floor(p.random(palette.length))];
           const col = p.color(colStr);
           
           // LEAVES (Soft transparent ellipses)
           col.setAlpha(180);
           p.fill(col);
           p.noStroke();
           p.ellipse(0, 0, 25, 25);

           // FLOWERS
           if (this.bloomProgress > 0.1 && season !== Season.WINTER) {
              const fPal = FLOWER_COLORS[season];
              const fCol = p.color(fPal[p.floor(p.random(fPal.length))]);
              
              // Breathing effect
              const size = 10 * this.bloomProgress + p.sin(p.frameCount * 0.1) * 2;
              
              if (p.random() < 0.4) {
                 p.fill(fCol);
                 p.ellipse(p.random(-15,15), p.random(-15,15), size, size);
              }
           }
           
           // FRUITS
           if (this.fruitProgress > 0.1) {
              const frCol = p.color(FRUIT_COLORS[p.floor(p.random(FRUIT_COLORS.length))]);
              p.fill(frCol);
              // Gravity effect
              const fSize = 12 * p.constrain(this.fruitProgress, 0, 1);
              p.ellipse(0, 12, fSize, fSize);
           }
        }
      }

      class Particle {
         type: string;
         x: number; y: number;
         vx: number; vy: number;
         life: number;
         color: any;
         size: number;

         constructor(type: string, x: number, y: number, tx?: number, ty?: number) {
            this.type = type;
            this.x = x;
            this.y = y;
            this.life = 255;
            
            if (type === 'energy') {
               const angle = p.atan2(ty! - y, tx! - x);
               const speed = 10;
               this.vx = p.cos(angle) * speed;
               this.vy = p.sin(angle) * speed;
               this.color = p.color(255, 215, 0); // Gold
               this.size = 5;
               this.life = 60; // Short life
            } else if (type === 'magic') {
               this.vx = p.random(-2, 2);
               this.vy = p.random(-3, -1);
               this.color = p.color(100, 255, 200);
               this.size = p.random(3,6);
            } else {
               // Generic environment particles
               this.vx = p.random(-0.5, 0.5);
               this.vy = p.random(-0.5, 0.5);
               this.color = p.color(255, 100);
               this.size = p.random(2,4);
            }
         }

         update() {
            this.x += this.vx;
            this.y += this.vy;
            this.life -= 5;
            this.size *= 0.95;
         }

         display() {
            p.noStroke();
            this.color.setAlpha(this.life);
            p.fill(this.color);
            p.ellipse(this.x, this.y, this.size, this.size);
         }
      }

      p.setup = () => {
        p.createCanvas(p.windowWidth, p.windowHeight);
        groundLevel = p.height - 50;
        
        // Initial environment particles
        for(let i=0; i<50; i++) {
           particles.push(new Particle('env', p.random(p.width), p.random(p.height)));
        }
        
        onCanvasReady(p);
      };

      p.windowResized = () => {
        p.resizeCanvas(p.windowWidth, p.windowHeight);
        groundLevel = p.height - 50;
      };

      p.draw = () => {
        const state = stateRef.current;
        const hand = handRef.current;
        const palette = COLOR_PALETTES[state.emotion];

        // Smooth Background Transition
        const targetBg = p.color(palette.bg);
        currentBg = p.lerpColor(currentBg, targetBg, 0.05);
        p.background(currentBg);

        // --- ENVIRONMENT ---
        // Stars/Particles
        if (p.frameCount % 5 === 0) {
            particles.push(new Particle('env', p.random(p.width), p.height));
        }

        // --- GROUND ---
        p.fill(p.red(currentBg)*0.8, p.green(currentBg)*0.8, p.blue(currentBg)*0.8);
        p.noStroke();
        p.beginShape();
        p.vertex(0, p.height);
        p.vertex(0, groundLevel);
        // Gentle hill curve
        p.bezierVertex(p.width*0.3, groundLevel-30, p.width*0.7, groundLevel+30, p.width, groundLevel);
        p.vertex(p.width, p.height);
        p.endShape();
        
        // Grass tufts
        p.stroke(p.red(currentBg)*0.9, p.green(currentBg)*0.9, p.blue(currentBg)*0.9);
        p.strokeWeight(2);
        for(let x=0; x<p.width; x+=40) {
           let gh = p.noise(x, p.frameCount*0.01) * 20;
           p.line(x, groundLevel, x-5, groundLevel-10-gh);
           p.line(x, groundLevel, x+5, groundLevel-8-gh);
        }

        // --- TREES ---
        for (let i = trees.length - 1; i >= 0; i--) {
           trees[i].grow();
           trees[i].display();
        }
        // Limit trees gently to prevent lag, but keep a good amount
        if (trees.length > CONFIG.maxTrees) trees.shift();

        // --- PARTICLES ---
        for (let i = particles.length - 1; i >= 0; i--) {
           particles[i].update();
           particles[i].display();
           if (particles[i].life <= 0) particles.splice(i, 1);
        }

        // --- INTERACTION ---
        if (hand.isActive) {
           // Draw Cursor
           p.noFill();
           p.stroke(255, 150);
           p.strokeWeight(2);
           p.ellipse(hand.x, hand.y, 40, 40);
           // Inner dot
           p.fill(255);
           p.noStroke();
           p.ellipse(hand.x, hand.y, 8, 8);

           if (hand.gesture === HandGesture.OPEN_PALM) {
              
              // 1. Check for Nurture Target
              let targetTree = null;
              let minDist = 9999;
              trees.forEach(t => {
                 const d = p.dist(hand.x, hand.y, t.x, t.y - 100 * t.scale); // Target canopy
                 if (d < minDist) {
                    minDist = d;
                    targetTree = t;
                 }
              });

              if (targetTree && minDist < CONFIG.nurtureDist) {
                 // NURTURE
                 handHoldTimer = 0;
                 (targetTree as OrganicTree).nurture();
                 
                 // Visual Energy Beam
                 if (p.frameCount % 2 === 0) {
                    particles.push(new Particle('energy', hand.x, hand.y, (targetTree as OrganicTree).x, (targetTree as OrganicTree).y - 150));
                 }
                 
                 // Hover Glow
                 p.noStroke();
                 p.fill(255, 215, 0, 80);
                 p.ellipse(hand.x, hand.y, 70, 70);

              } else {
                 // PLANT
                 const moved = p.dist(hand.x, hand.y, lastHandPos.x, lastHandPos.y);
                 if (moved < 20) handHoldTimer++; // More forgiving tolerance
                 else handHoldTimer = 0;

                 // Charging ring
                 const progress = p.constrain(handHoldTimer / CONFIG.holdToPlantFrames, 0, 1);
                 p.noFill();
                 p.stroke(palette.primary);
                 p.strokeWeight(4);
                 p.arc(hand.x, hand.y, 50, 50, -p.HALF_PI, -p.HALF_PI + (p.TWO_PI * progress));

                 if (handHoldTimer > CONFIG.holdToPlantFrames) {
                    trees.push(new OrganicTree(hand.x, groundLevel));
                    handHoldTimer = 0;
                    // Explosion of life particles
                    for(let i=0; i<15; i++) {
                       particles.push(new Particle('magic', hand.x, groundLevel));
                    }
                 }
              }
           }
           lastHandPos = { x: hand.x, y: hand.y };
        }
      };
    };

    p5InstanceRef.current = new p5(sketch, containerRef.current);

    return () => {
      if (p5InstanceRef.current) p5InstanceRef.current.remove();
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
};

export default ForestSketch;
