# Tetris

A classic Tetris game built with vanilla HTML, CSS, and JavaScript. Playable on both desktop and mobile devices.

## Play

Open `index.html` in a web browser, or host it locally to play on mobile:

```bash
# Using Python
cd E:\code\tetris
python -m http.server 8080

# Using Node.js
npx serve E:\code\tetris
```

Then access `http://localhost:8080` (or your local IP for mobile).

## Controls

### Desktop

| Key | Action |
|-----|--------|
| ← → | Move left/right |
| ↑ | Rotate clockwise |
| Z | Rotate counter-clockwise |
| ↓ | Soft drop |
| Space | Hard drop |
| C | Hold piece |
| P | Pause |
| Enter | Restart (when game over) |

### Mobile

Touch controls appear automatically on mobile devices:
- **↻** - Rotate
- **⤓** - Hard drop
- **HOLD** - Hold/swap piece
- **← ↓ →** - Move and soft drop

## Features

- 7-bag randomization for fair piece distribution
- Ghost piece showing landing position
- Hold system to swap pieces
- Wall kicks (SRS rotation system)
- Increasing difficulty with levels
- Responsive design for mobile play

## Scoring

| Action | Points |
|--------|--------|
| Soft drop | 1 per cell |
| Hard drop | 2 per cell |
| 1 line | 100 × level |
| 2 lines | 300 × level |
| 3 lines | 500 × level |
| 4 lines (Tetris) | 800 × level |

## Files

- `index.html` - Game structure
- `style.css` - Styling and responsive layout
- `tetris.js` - Game logic
