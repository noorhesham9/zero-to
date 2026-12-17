// Original studio studies. The only photographed frame here is a crop of
// our own WebGL world. No client art, brand claims or network image sources.
export function atelier(mark, photo) {
  const paper = '#fff3df',
    ink = '#0d0e14',
    blue = '#244bff',
    fire = '#ff6838'
  const tau = Math.PI * 2
  function make(w, h, draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const g = canvas.getContext('2d')
    const rect = (x, y, w, h, c, r = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fill()
    }
    const disc = (x, y, r, c) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, y, r, 0, tau)
      g.fill()
    }
    const text = (str, x, y, size, c, font = 'Anton') => {
      g.fillStyle = c
      g.font = size + 'px ' + font
      g.fillText(str, x, y)
    }
    const logo = (x, y, height, c) => {
      g.save()
      g.translate(x, y)
      g.scale(height / 1004, height / 1004)
      g.translate(-31, -58)
      g.fillStyle = c
      g.fill(mark, 'evenodd')
      g.restore()
    }
    const ramp = (...cols) => {
      const t = g.createLinearGradient(0, 0, w, h * 0.4)
      cols.forEach((c, i) => t.addColorStop(i / (cols.length - 1), c))
      return t
    }
    const poster = (x, y, w, h) => {
      if (photo.width) g.drawImage(photo, 0, 22, 310, 308, x, y, w, h)
      else rect(x, y, w, h, blue)
    }
    function lens(x, y, r) {
      for (let k = 0; k < 17; k++) {
        const q = r * (1 - k * 0.021)
        const grad = g.createLinearGradient(x - r, y - r, x + r, y + r)
        const c =
          k % 3 === 0
            ? ['#424859', '#ffffff', '#171b24', '#16151a', '#9a9daa', '#080814']
            : ['#151827', '#343747', '#080910', '#16171a', '#292935', '#03030b']
        c.forEach((v, j) => grad.addColorStop(j / 5, v))
        disc(x, y, q, grad)
      }
      for (let i = 0; i < 100; i++) {
        const a = (i * tau) / 100
        g.save()
        g.translate(x, y)
        g.rotate(a)
        rect(-0.8, -r * 0.96, 1.5, r * 0.045, '#828295')
        g.restore()
      }
      const glass = g.createRadialGradient(
        x - r * 0.14,
        y - r * 0.3,
        1,
        x,
        y,
        r * 0.65,
      )
      ;[
        '#c3fdff',
        '#3252a2',
        '#131d48',
        '#070813',
        '#1f2086',
        '#06091c',
        '#3b415c',
      ].forEach((c, i) => glass.addColorStop(i / 6, c))
      disc(x, y, r * 0.645, glass)
      disc(x, y, r * 0.34, '#000114be')
      const ar = (a, b, s, c, width) => {
        g.beginPath()
        g.arc(x, y, s * r, a, b)
        g.strokeStyle = c
        g.lineWidth = width
        g.stroke()
      }
      ar(0.2, 1.3, 0.57, '#6386ff', 3)
      ar(3.45, 4.9, 0.48, '#c7e5ff85', 4)
      disc(x - r * 0.2, y - r * 0.36, r * 0.064, '#ffffffc8')
      disc(x + r * 0.13, y + r * 0.32, r * 0.041, fire)
    }
    draw({ g, rect, disc, text, logo, ramp, lens, poster })
    g.globalCompositeOperation = 'source-atop'
    rect(0, 0, w, h, ramp('#03062745', '#ffffff17', '#0000000a', '#03041540'))
    return canvas
  }
  return [
    make(300, 398, ({ rect, text, logo }) => {
      rect(0, 0, 300, 398, paper)
      text('FROM ZERO.', 12, 81, 69, ink)
      logo(54, 94, 223, blue)
      text('TO EVERYTHING.', 12, 380, 47, ink)
      rect(12, 100, 6, 211, fire)
    }),
    make(390, 278, ({ rect, text, disc, lens, ramp }) => {
      rect(232, 0, 107, 32, '#8a8994', 9)
      rect(266, 1, 66, 13, '#24242e', 4)
      rect(18, 15, 78, 30, '#595867', 8)
      rect(131, 1, 122, 58, ramp('#fff6d6', '#505056', '#f2ebdf'), 10)
      rect(1, 29, 388, 220, ramp('#242530', '#44414a', ink), 25)
      rect(
        1,
        30,
        388,
        46,
        ramp('#7c7d88', '#ece5da', '#a8a7b1', '#ece7d9', '#868692'),
        12,
      )
      rect(2, 232, 385, 14, '#949295', 7)
      rect(12, 85, 56, 137, '#080a11', 10)
      for (let i = 0; i < 12; i++)
        rect(14 + i * 4.2, 89, 1.6, 126, '#343544', 1)
      rect(280, 39, 77, 29, '#161821', 4)
      rect(291, 41, 43, 16, '#414c6b', 3)
      disc(80, 54, 8, fire)
      text('ZERO-TO', 17, 64, 19, ink)
      lens(206, 152, 124)
    }),
    make(234, 406, ({ rect, text, poster, disc }) => {
      rect(0, 0, 234, 406, paper, 17)
      disc(20, 21, 9, blue)
      text('ZERO-TO', 37, 30, 20, ink)
      poster(7, 42, 220, 270)
      text('EVERYTHING.', 10, 364, 45, ink)
      rect(10, 380, 188, 2, ink)
      rect(10, 387, 100, 2, ink)
      disc(212, 385, 9, fire)
    }),
    make(312, 400, ({ rect, text, disc }) => {
      rect(0, 0, 312, 400, blue)
      text('Aa', 6, 275, 290, paper)
      text('A B C D E F G H I J K L M', 12, 332, 24, paper)
      text('N O P Q R S T U V W X Y Z', 12, 366, 24, paper)
      disc(276, 39, 18, fire)
    }),
    make(328, 342, ({ g, rect, disc, text }) => {
      ;[fire, '#ffbc93', paper, '#ac99ff', blue].forEach((c, i) => {
        g.save()
        g.translate(99, 310)
        g.rotate((i - 1.2) * 0.276)
        rect(-43, -285, 86, 310, '#141424', 5)
        rect(-41, -282, 82, 305, paper, 4)
        rect(-39, -280, 78, 200, c)
        rect(-39, -148, 78, 68, '#00011922')
        text('0' + i, -31, -45, 22, ink)
        g.restore()
      })
      disc(99, 310, 9, ink)
    }),
    make(567, 165, ({ g, rect, poster }) => {
      rect(0, 0, 567, 165, ink)
      for (let i = 0; i < 34; i++) {
        rect(6 + i * 16.55, 5, 9, 9, paper, 1)
        rect(6 + i * 16.55, 151, 9, 9, paper, 1)
      }
      for (let j = 0; j < 3; j++) {
        g.save()
        g.beginPath()
        g.rect(6 + j * 187, 20, 181, 125)
        g.clip()
        poster(j * 187 - 35 * j, 12 - 33 * j, 200 + j * 50, 165 + 50 * j)
        g.restore()
      }
    }),
    make(310, 400, ({ rect, text, logo }) => {
      rect(0, 0, 310, 400, fire)
      logo(36, 19, 301, ink)
      text('ZERO-TO', 14, 385, 63, ink)
    }),
    make(442, 302, ({ rect, text, poster, disc, logo }) => {
      rect(0, 0, 442, 302, paper, 9)
      rect(7, 32, 428, 263, '#0d0d1d', 4)
      for (let i = 0; i < 3; i++) disc(18 + 14 * i, 16, 4, i ? ink : fire)
      poster(202, 32, 233, 263)
      logo(21, 47, 36, paper)
      text('FROM', 19, 158, 60, paper)
      text('ZERO.', 19, 222, 60, paper)
      rect(21, 251, 97, 22, blue, 16)
    }),
    make(304, 304, ({ lens }) => lens(152, 152, 152)),
    make(280, 398, ({ rect, text, disc }) => {
      rect(0, 0, 280, 398, paper)
      for (let i = 0; i < 22; i++)
        rect(15, 125 + i * 11, i % 4 === 0 ? 163 : 244, 3, ink)
      text('ZERO—TO', 13, 93, 66, ink)
      disc(186, 292, 78, blue)
      disc(224, 311, 35, fire)
      text('01', 14, 382, 28, ink)
    }),
  ]
}
