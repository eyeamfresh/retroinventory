/**
 * Minimal local SMTP catcher for development: accepts any message and logs
 * it instead of delivering. Run:  node scripts/dev-smtp-server.mjs [port]
 * Then set .dev.vars to SMTP_HOST=127.0.0.1, SMTP_PORT=2525 and start the
 * app — verification emails will "send" and be printed here.
 */

import net from "node:net"

const port = Number(process.argv[2] ?? 2525)

const server = net.createServer((socket) => {
  console.log(`[smtp] connection from ${socket.remoteAddress}`)

  socket.write("220 dev.catch ESMTP RetroVault dev catcher\r\n")

  let buffer = ""
  let inData = false
  let envelope = { from: "", to: [] }
  let message = []

  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8")

    let index

    while ((index = buffer.indexOf("\r\n")) !== -1) {
      const line = buffer.slice(0, index)

      buffer = buffer.slice(index + 2)

      if (inData) {
        if (line === ".") {
          inData = false
          console.log(
            `[smtp] message captured — from: ${envelope.from} to: ${envelope.to.join(", ")}`,
          )
          console.log("[smtp] ---- begin message ----")
          message.forEach((l) => console.log(`[smtp] ${l}`))
          console.log("[smtp] ---- end message ----")
          envelope = { from: "", to: [] }
          message = []
          socket.write("250 OK message accepted\r\n")
          continue
        }

        if (line.startsWith("..")) {
          message.push(line.slice(1))
        } else {
          message.push(line)
        }

        continue
      }

      const verb = line.split(" ")[0].toUpperCase()

      switch (verb) {
        case "EHLO":
          socket.write("250-dev.catch greets you\r\n250-SIZE 10485760\r\n250 OK\r\n")
          break
        case "HELO":
          socket.write("250 dev.catch greets you\r\n")
          break
        case "MAIL":
          envelope.from = line.slice(10).trim()
          socket.write("250 OK\r\n")
          break
        case "RCPT":
          envelope.to.push(line.slice(8).trim())
          socket.write("250 OK\r\n")
          break
        case "DATA":
          inData = true
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n")
          break
        case "RSET":
          envelope = { from: "", to: [] }
          message = []
          socket.write("250 OK\r\n")
          break
        case "NOOP":
          socket.write("250 OK\r\n")
          break
        case "QUIT":
          socket.write("221 Bye\r\n")
          socket.end()
          break
        default:
          socket.write("250 OK\r\n")
      }
    }
  })

  socket.on("error", () => {})
})

server.listen(port, "127.0.0.1", () => {
  console.log(`[smtp] dev catcher listening on 127.0.0.1:${port}`)
})
