// 게임 진행 상태
export const GamePhase = Object.freeze({

    WAITING_FOR_OBJECT: "waiting_for_object",

    PUZZLE_SOLVED: "puzzle_solved",

    CLEARED: "cleared"
});


// 게임 상태 관리
export class GameState {

    constructor(stageId = 1) {

        this.stage = stageId;

        this.phase =
            GamePhase.WAITING_FOR_OBJECT;

        this.attempts = 0;
    }

    // 그림 제출 횟수 기록
    recordAttempt() {

        this.attempts++;
    }

    // 퍼즐 해결 상태로 변경
    markSolved() {

        if (
            this.phase ===
            GamePhase.WAITING_FOR_OBJECT
        ) {

            this.phase =
                GamePhase.PUZZLE_SOLVED;
        }
    }

    // 퍼즐 해결 여부
    isSolved() {

        return (
            this.phase === GamePhase.PUZZLE_SOLVED ||
            this.phase === GamePhase.CLEARED
        );
    }

    // 스테이지 클리어 여부
    isCleared() {

        return this.phase ===
            GamePhase.CLEARED;
    }

    // 목표 지점 도착 검사
    checkGoal(player, goal) {

        if (
            this.phase !==
            GamePhase.PUZZLE_SOLVED
        ) {
            return false;
        }

        const distance = Math.hypot(

            player.position.x - goal.position.x,

            player.position.z - goal.position.z
        );

        if (distance <= 0.8) {

            this.phase = GamePhase.CLEARED;

            return true;
        }

        return false;
    }
}