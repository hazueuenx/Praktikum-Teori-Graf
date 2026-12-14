import random

BOARD_SIZE = 8
MOVES = {(2,1),(1,2),(-1,2),(-2,1),(-2,-1),(-1,-2),(1,-2),(2,-1)}

def set_neighbors(x, y, board):
    result = []
    for (dx, dy) in MOVES:
        nx = x + dx
        ny = y + dy
        if 0 <= nx < BOARD_SIZE and 0 <= ny < BOARD_SIZE and board[nx][ny] == -1:
            result.append((nx, ny))
        
    return result

def set_degree(x, y, board):
    return len(set_neighbors(x, y, board))

def open_tour(startX, startY):
    board = [[-1 for _ in range(BOARD_SIZE)] for _ in range (BOARD_SIZE)]
    x, y = startX, startY
    board[x][y] = 0

    for step in range(1, BOARD_SIZE * BOARD_SIZE):
        next_stop = set_neighbors(x, y, board)
        if not next_stop:
            return False

        next_stop.sort(key=lambda p: set_degree(p[0], p[1], board))
        x, y = next_stop[0]
        board[x][y] = step

    return board

def closed_tour(startX, startY, max_restarts=1000, limit=5000):
    for _ in range(max_restarts):
        board = [[-1 for _ in range(BOARD_SIZE)] for _ in range(BOARD_SIZE)]
        board[startX][startY] = 0
        start_neighbors = set_neighbors(startX, startY, board)
        count = [0]

        def solve(x, y, step):
            if step == BOARD_SIZE * BOARD_SIZE:
                return (x, y) in start_neighbors

            count[0] += 1
            if count[0] > limit:
                return False

            candidates = set_neighbors(x, y, board)
            random.shuffle(candidates)
            candidates.sort(key=lambda p: set_degree(p[0], p[1], board))

            for nx, ny in candidates:
                board[nx][ny] = step
                if solve(nx, ny, step + 1):
                    return True
                board[nx][ny] = -1
                if count[0] > limit:
                    return False

            return False

        if solve(startX, startY, 1):
            return board

    return False

def print_board(board):
    for row in board:
        print(" ".join(f"{v:2d}" for v in row))

def main():
    startX = -1
    startY = -1
    while startX < 0 or startX >= BOARD_SIZE or startY < 0 or startY >= BOARD_SIZE:
        startX = int(input("Starting position x = "))
        startY = int(input("Starting position y = "))

    print("Open tour:")
    hasil = open_tour(startX, startY)
    if hasil:
        print_board(hasil)
    else:
        print("Fail (dead end), try another starting position")

    print("\nClosed tour:")
    hasil = closed_tour(startX, startY)
    if hasil:
        print_board(hasil)
    else:
        print("Not found")

if __name__ == "__main__":
    main()