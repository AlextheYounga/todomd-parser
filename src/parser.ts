export interface TodoItem {
    raw: string;
    text: string;
    completed: boolean;
    priority?: string;
    estimate?: string;
    projects: string[];
    contexts: string[];
    references: string[];
    dates: string[];
    creationDate?: string;
    completionDate?: string;
    children: TodoItem[];
}

export interface TodoSection {
    heading: string | null;
    items: TodoItem[];
}

export interface TodoDocument {
    sections: TodoSection[];
}

export function parseTodoMarkdown(markdown: string): TodoDocument {
    const lines = markdown.split(/\r?\n/);
    const sections: TodoSection[] = [];
    let currentSection: TodoSection = { heading: null, items: [] };
    sections.push(currentSection);

    let stack: Array<{ indent: number; item: TodoItem }> = [];

    for (const line of lines) {
        if (!line.trim()) {
            continue;
        }

        const heading = parseHeading(line);
        if (heading) {
            if (
                currentSection.items.length === 0 &&
                currentSection.heading === null &&
                sections.length === 1
            ) {
                currentSection.heading = heading;
            } else {
                currentSection = { heading, items: [] };
                sections.push(currentSection);
            }
            stack = [];
            continue;
        }

        const taskIndent = getTaskIndent(line);
        if (taskIndent === null) {
            continue;
        }

        const item = parseTask(line.trim());
        if (!item) {
            continue;
        }

        while (stack.length && stack[stack.length - 1].indent >= taskIndent) {
            stack.pop();
        }

        if (stack.length) {
            stack[stack.length - 1].item.children.push(item);
        } else {
            currentSection.items.push(item);
        }

        stack.push({ indent: taskIndent, item });
    }

    const nonEmptySections = sections.filter((section) => section.items.length > 0);
    return { sections: nonEmptySections };
}

function parseHeading(line: string): string | null {
    const match = line.match(/^#{2,6}\s+(.*)$/);
    return match ? match[1].trim() : null;
}

function getTaskIndent(line: string): number | null {
    const match = line.match(/^(\s*)[-*]\s+\[(?: |x|X)\]/);
    return match ? match[1].length : null;
}

function parseTask(line: string): TodoItem | null {
    const bulletStripped = line.replace(/^[-*]\s+/, "");
    const checkboxMatch = bulletStripped.match(/^\[( |x|X)\]\s*/);
    if (!checkboxMatch) {
        return null;
    }

    const completed = checkboxMatch[1].toLowerCase() === "x";
    let remainder = bulletStripped.slice(checkboxMatch[0].length);

    const priorityMatch = remainder.match(/^\(([A-Z])\)\s+/);
    let priority: string | undefined;
    if (priorityMatch) {
        priority = priorityMatch[1];
        remainder = remainder.slice(priorityMatch[0].length);
    }

    const tokens = remainder.split(/\s+/).filter(Boolean);
    const textParts: string[] = [];
    const projects: string[] = [];
    const contexts: string[] = [];
    const references: string[] = [];
    const dates: string[] = [];
    let estimate: string | undefined;

    for (const token of tokens) {
        if (/^#\S+/.test(token)) {
            projects.push(token.slice(1));
            continue;
        }

        if (/^\+\S+/.test(token)) {
            projects.push(token.slice(1));
            continue;
        }

        if (/^@\S+/.test(token)) {
            contexts.push(token.slice(1));
            continue;
        }

        if (/^~\S+/.test(token)) {
            if (!estimate) {
                estimate = token.slice(1);
            }
            continue;
        }

        const referenceMatch = token.match(/^\[(.+)\]$/);
        if (referenceMatch) {
            references.push(referenceMatch[1]);
            continue;
        }

        if (/^\d{4}-\d{2}-\d{2}$/.test(token)) {
            dates.push(token);
            continue;
        }

        textParts.push(token);
    }

    let creationDate: string | undefined;
    let completionDate: string | undefined;

    if (dates.length) {
        if (completed) {
            completionDate = dates[0];
            creationDate = dates[1];
        } else {
            creationDate = dates[0];
        }
    }

    const text = textParts.join(" ").trim();

    return {
        raw: line.trim(),
        text,
        completed,
        priority,
        estimate,
        projects,
        contexts,
        references,
        dates,
        creationDate,
        completionDate,
        children: [],
    };
}
