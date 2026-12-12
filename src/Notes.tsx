import { navigate } from "./links";
import { Icon } from "./art";
export function Notes() {
  return (
    <main className="notes-page">
      <button
        aria-label="Choose a game"
        className="home-word"
        onClick={() => navigate("")}
      >
        <Icon name="back" /> Games
      </button>
      <div className="note-paper">
        <p>等車唔想咁熱，你會加啲咩？</p>
        <h1>What would you add to make this stop cooler?</h1>
        <div className="note-sketches" aria-hidden="true">
          <svg
            viewBox="0 0 480 98"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 87q40-5 92-2m-51-3 3-28-17-18m28 46-2-29 16-16m-23 3 2-24M34 55C-2 68 5 25 24 30 18 6 43 7 50 13 67-5 94 9 87 28c28-12 34 39-10 30" />
            <path d="M178 85q63-4 131 0m-112-4 2-38m94 39-1-40m-115 0 18-29 100 1 17 30q-11 14-22 0-11 16-23-1-12 14-23 0-12 15-23 0-11 14-22 0-11 15-22-1ZM214 14l-13 29m28-30-8 30m23-29v29m15-29 8 28m10-28 13 30" />
            <path d="M378 82q43-3 92 1m-82-31v-8q11-37 49-27 21 4 23 35m-82-3 89 1 2 10-92-1 1-10Zm15 10-5 21m58-20 8 20m-54-31q3-21 21-19t26 18" />
          </svg>
        </div>
        <p className="note-invite">
          畫低或者寫低，貼喺海報旁邊。
          <br />
          <span>Draw it or write it. Stick it beside the poster.</span>
        </p>
      </div>
    </main>
  );
}
