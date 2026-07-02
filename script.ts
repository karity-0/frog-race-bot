import "frida-il2cpp-bridge";


Object.defineProperty(Il2Cpp, "unityVersion", {
    get: () => "2022.3.62f2",
    configurable: true
});


Il2Cpp.perform( () => {

    try {
        console.log("il2cpp bridge attached successfully");

        const frog = Il2Cpp.domain.assembly("Assembly-CSharp").image.class(
            "Frog"
        );
        const jump = Il2Cpp.domain.assembly("Assembly-CSharp").image.class(
            "JumpController"
        );
        const mgrClass = Il2Cpp.domain.assembly("Assembly-CSharp").image.class(
            "FrogGameStatusManager"
        );


        const jumpStates = new Map<string, { injected: boolean; prevScaleX: number; }>();


        let cachedMgr: Il2Cpp.Object | null = null;
        function getManager(): Il2Cpp.Object | null {
            if (cachedMgr !== null && !cachedMgr.isNull()) return cachedMgr;

            const inst = Il2Cpp.gc.choose(mgrClass);

            if (inst.length > 0) { cachedMgr = inst[0]; return cachedMgr; }

            return null;
        }


        let obstacleCache: { x: number; y: number; size: number; }[] | null = null;
        function loadObstacles() {
            if (obstacleCache !== null) return obstacleCache;

            const mgr = getManager();

            if (mgr === null) return null;

            const obstacles = mgr.field("obstacles").value as Il2Cpp.Object;

            if (obstacles.isNull()) return null;

            const count = obstacles.method("get_Count").invoke() as number;

            if (count === 0) return null;

            const arr: { x: number; y: number; size: number; }[] = [];
            for (let i = 0; i < count; i++) {

                const o = obstacles.method("get_Item").invoke(i) as Il2Cpp.Object;

                if (o.isNull()) continue;

                const info = o.field("info").value as Il2Cpp.Object;

                if (info.isNull()) continue;

                arr.push({
                    x: info.field("x").value as number,
                    y: info.field("y").value as number,
                    size: info.field("size").value as number,
                });

            }
            arr.sort((a, b) => a.y - b.y);
            obstacleCache = arr;
            return obstacleCache;
        }

        
        const FAST_DIST = 3500;
        const MID_DIST = 5300;
        const MARGIN = 900;

        const FAST_SCALE = 0.85;
        const MID_SCALE = 0.65;


        jump.method("Update").implementation = function() {
            this.method("Update").invoke();

            const id = this.handle.toString();

            if (!jumpStates.has(id))
                jumpStates.set(id, { injected: false, prevScaleX: 0 });

            const st = jumpStates.get(id)!;

            const frogInstance = this.field("frog").value as Il2Cpp.Object;
            const gaugeTransform = this.field("guage").value as Il2Cpp.Object;

            if (frogInstance.isNull() || gaugeTransform.isNull()) return;

            const myX = frogInstance.field("x").value as number;
            const myY = frogInstance.field("y").value as number;
            
            const localScale = gaugeTransform.method("get_localScale").invoke() as Il2Cpp.Object;
            const scaleX = localScale.field("x").value as number;

            if (scaleX > st.prevScaleX + 0.05) st.injected = false;

            let TARGET_SCALE = FAST_SCALE;
            if (myY > 0) {
                const obs = loadObstacles();

                if (obs) {
                    const fastLandY = myY + FAST_DIST;
                    const fastHit = obs.find(o =>
                        Math.abs(o.y - fastLandY) < (o.size + MARGIN) &&
                        Math.abs(o.x - myX) < o.size
                    );

                    if (fastHit) {
                        const midLandY = myY + MID_DIST;
                        const midHit = obs.find(o =>
                            Math.abs(o.y - midLandY) < (o.size + MARGIN) &&
                            Math.abs(o.x - myX) < o.size
                        );

                        TARGET_SCALE = midHit ? FAST_SCALE : MID_SCALE;
                    }
                }
            }

            
            if (!st.injected && st.prevScaleX > TARGET_SCALE && scaleX <= TARGET_SCALE) {
                st.injected = true;

                const mode = (TARGET_SCALE === MID_SCALE) ? "🛡️" : "⚡";
                console.log(`${mode} cross @ ${scaleX.toFixed(2)} y=${myY}`);

                this.method("OnMouseDown").invoke();
            }

            st.prevScaleX = scaleX;
        }


    } catch(e) {
        console.error(`error: ${e}`);
    }

});