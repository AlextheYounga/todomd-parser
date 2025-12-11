import fs from "fs";
import path from "path";
import { parseTodoMarkdown, TodoDocument } from "../src/parser";

const readExample = (): string =>
    fs.readFileSync(path.join(__dirname, "..", "example", "TODO.md"), "utf8");

describe("parseTodoMarkdown", () => {
    it("parses the example TODO.md with sections and nested tasks", () => {
        const doc: TodoDocument = parseTodoMarkdown(readExample());

        expect(doc.sections.map((section) => section.heading)).toEqual([
            "Todo",
            "In Progress",
            "Done ✓",
        ]);

        const todo = doc.sections[0];
        expect(todo.items).toHaveLength(2);

        const first = todo.items[0];
        expect(first.text).toBe("Work on the website");
        expect(first.completed).toBe(false);
        expect(first.estimate).toBe("3d");
        expect(first.projects).toEqual(["feat"]);
        expect(first.contexts).toEqual(["john"]);
        expect(first.creationDate).toBe("2020-03-20");

        const second = todo.items[1];
        expect(second.text).toBe("Fix the homepage");
        expect(second.children).toHaveLength(1);
        expect(second.children[0].text).toBe("Sub-task or description");

        const done = doc.sections[2];
        expect(done.items[0].completed).toBe(true);
        expect(done.items[0].text).toBe("Create my first TODO.md");
    });

    it("handles priorities, dates, and references in todo.txt style lines", () => {
        const doc = parseTodoMarkdown(
            `
- [x] (A) Finish docs @team +docs 2024-02-10 2024-02-05
- [ ] (C) Start new feature #feat ~2d [JIRA-123]
    `.trim(),
        );

        expect(doc.sections).toHaveLength(1);
        const [section] = doc.sections;
        expect(section.heading).toBeNull();

        const completed = section.items[0];
        expect(completed.completed).toBe(true);
        expect(completed.priority).toBe("A");
        expect(completed.completionDate).toBe("2024-02-10");
        expect(completed.creationDate).toBe("2024-02-05");
        expect(completed.contexts).toEqual(["team"]);
        expect(completed.projects).toEqual(["docs"]);
        expect(completed.text).toBe("Finish docs");

        const pending = section.items[1];
        expect(pending.priority).toBe("C");
        expect(pending.completed).toBe(false);
        expect(pending.estimate).toBe("2d");
        expect(pending.projects).toEqual(["feat"]);
        expect(pending.references).toEqual(["JIRA-123"]);
        expect(pending.text).toBe("Start new feature");
    });

    it("ignores non-task lines and keeps a flat section when headings are absent", () => {
        const doc = parseTodoMarkdown(
            `
This is a heading-ish line but without markdown marker
- [ ] Just a task line
Some description paragraph that should be ignored
    `.trim(),
        );

        expect(doc.sections).toHaveLength(1);
        expect(doc.sections[0].items).toHaveLength(1);
        expect(doc.sections[0].items[0].text).toBe("Just a task line");
    });
});
