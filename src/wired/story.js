import { PROFILE } from "../data/profile.js";

const HOME_PATH = `/home/${PROFILE.identity.nickname}`;

const level = (id, narrative, prompt, answers, hint, fragment, fileName) => ({
  id,
  narrative,
  prompt,
  answers,
  hintPath: `${HOME_PATH}/.wired/hints/${id}.txt`,
  hint,
  fragment: { id: `fragment-${id}`, fileName, content: fragment },
});

export const WIRED_STORY = Object.freeze({
  levels: Object.freeze([
    level(
      "node-07",
      {
        en: "At 02:17, a packet appears in an offline log. It carries no address, only eight-bit groups and a question: is anyone reading?",
        ru: "В 02:17 в автономном журнале появляется пакет. В нём нет адреса — только восьмибитные группы и вопрос: кто-нибудь читает?",
      },
      {
        en: "Decode the ASCII bytes: 01001110 01001111 01000100 01000101",
        ru: "Расшифруй байты ASCII: 01001110 01001111 01000100 01000101",
      },
      ["NODE"],
      {
        en: "Split the stream into bytes. Convert each byte to a character; the result names a point in a network.",
        ru: "Раздели поток на байты. Преобразуй каждый байт в символ; получится название точки сети.",
      },
      {
        en: "A node is not a place until something answers.",
        ru: "Узел — ещё не место, пока кто-нибудь не ответил.",
      },
      "wired-fragment-01.txt",
    ),
    level(
      "quiet-carrier",
      {
        en: "The reply is delayed, then arrives as hexadecimal pairs. The sender repeats one word as if it were testing the line.",
        ru: "Ответ запаздывает, а затем приходит парами шестнадцатеричных цифр. Отправитель повторяет одно слово, будто проверяет линию.",
      },
      {
        en: "Read each hex pair as an ASCII byte: 57 49 52 45 44",
        ru: "Прочитай каждую пару hex как байт ASCII: 57 49 52 45 44",
      },
      ["WIRED"],
      {
        en: "Each pair is one byte in hexadecimal. Convert the byte values to ASCII characters.",
        ru: "Каждая пара — один байт в шестнадцатеричной системе. Преобразуй байты в символы ASCII.",
      },
      {
        en: "The carrier has a name now. The line is still empty.",
        ru: "Теперь у несущей есть имя. Линия всё ещё пуста.",
      },
      "wired-fragment-02.txt",
    ),
    level(
      "borrowed-alphabet",
      {
        en: "A third transmission uses letters instead of numbers. Its alphabet has been moved three places forward.",
        ru: "Третья передача использует буквы вместо чисел. Алфавит сдвинут на три позиции вперёд.",
      },
      {
        en: "Move each letter in OLVWHQ three places back: what instruction remains?",
        ru: "Сдвинь каждую букву в OLVWHQ на три позиции назад: какая команда останется?",
      },
      ["LISTEN"],
      {
        en: "This is a Caesar shift. To undo a shift forward by three, move every letter back by three, wrapping around A.",
        ru: "Это шифр Цезаря. Чтобы отменить сдвиг вперёд на три, передвинь каждую букву назад на три, зациклив алфавит у A.",
      },
      {
        en: "Listening changes the shape of silence.",
        ru: "Если слушать, тишина меняет форму.",
      },
      "wired-fragment-03.txt",
    ),
    level(
      "interval",
      {
        en: "The signal pauses in measured intervals. Its rhythm doubles the space after each pulse.",
        ru: "Сигнал делает размеренные паузы. После каждого импульса промежуток удваивается.",
      },
      {
        en: "Continue the sequence: 2, 4, 8, 16, ?",
        ru: "Продолжи последовательность: 2, 4, 8, 16, ?",
      },
      ["32"],
      {
        en: "Compare each number with the one before it. The same operation is repeated each time.",
        ru: "Сравни каждое число с предыдущим. Каждый раз повторяется одна и та же операция.",
      },
      {
        en: "Thirty-two beats pass before the reply returns.",
        ru: "Проходит тридцать два такта, прежде чем вернётся ответ.",
      },
      "wired-fragment-04.txt",
    ),
    level(
      "first-address",
      {
        en: "The log begins to resemble a route. A new packet carries a familiar word in binary, byte by byte.",
        ru: "Журнал начинает походить на маршрут. Новый пакет несёт знакомое слово в двоичном виде, байт за байтом.",
      },
      {
        en: "Decode the ASCII bytes: 01001000 01001111 01001101 01000101",
        ru: "Расшифруй байты ASCII: 01001000 01001111 01001101 01000101",
      },
      ["HOME"],
      {
        en: "Convert each eight-bit group to its ASCII character. The result is a destination, not a street address.",
        ru: "Преобразуй каждую восьмибитную группу в символ ASCII. Результат — место назначения, а не почтовый адрес.",
      },
      {
        en: "An address can be remembered without being written down.",
        ru: "Адрес можно помнить, не записывая его.",
      },
      "wired-fragment-05.txt",
    ),
    level(
      "return-channel",
      {
        en: "A return channel opens. The sender no longer repeats itself; it asks for the smallest possible action.",
        ru: "Открывается обратный канал. Отправитель больше не повторяется и просит о самом простом действии.",
      },
      {
        en: "Read these hexadecimal ASCII bytes: 4F 50 45 4E",
        ru: "Прочитай эти шестнадцатеричные байты ASCII: 4F 50 45 4E",
      },
      ["OPEN"],
      {
        en: "Translate the pairs from hexadecimal to byte values, then read the ASCII characters.",
        ru: "Переведи пары из hex в значения байтов, затем прочитай символы ASCII.",
      },
      {
        en: "The channel opens from both sides.",
        ru: "Канал открывается с обеих сторон.",
      },
      "wired-fragment-06.txt",
    ),
    level(
      "presence",
      {
        en: "The last packet contains no coordinates. It asks a logical question instead: if the line returns your own signal, what has changed?",
        ru: "В последнем пакете нет координат. Вместо этого он задаёт логический вопрос: если линия возвращает твой же сигнал, что изменилось?",
      },
      {
        en: "Complete the sentence with one word: a signal was sent, a reply arrived, so someone is _____.",
        ru: "Закончи фразу одним словом: сигнал отправили, ответ пришёл, значит кто-то здесь _____.",
      },
      ["HERE", "PRESENT"],
      {
        en: "The answer describes existence at this moment, not a location or a name.",
        ru: "Ответ описывает присутствие в этот момент, а не место или имя.",
      },
      {
        en: "No connection was proven. Only a reply, and the choice to answer it.",
        ru: "Соединение не доказано. Есть только ответ и решение ответить на него.",
      },
      "wired-fragment-07.txt",
    ),
  ]),
  projects: Object.freeze(["sysspectogram", "pentagra", "gavel", "rustcraft"]),
  secretEnding: Object.freeze({
    title: { en: "THE RETURNING SIGNAL", ru: "ВОЗВРАЩАЮЩИЙСЯ СИГНАЛ" },
    body: {
      en: "The four side channels align with the seven fragments. Nothing answers from beyond the network. The archive was waiting for a reader to connect its separate notes. A final line appears: keep the channel open, and leave room for another voice.",
      ru: "Четыре боковых канала соединяются с семью фрагментами. Из-за пределов сети никто не отвечает. Архив ждал читателя, который соединит отдельные заметки. Появляется последняя строка: оставь канал открытым и место для другого голоса.",
    },
  }),
});

export function normalizeWiredAnswer(answer) {
  return String(answer ?? "").normalize("NFKC").trim().toLocaleUpperCase("en-US").replace(/\s+/g, " ");
}
