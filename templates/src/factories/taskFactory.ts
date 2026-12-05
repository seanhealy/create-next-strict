import { Factory } from "fishery";

export type Task = {
	id: string;
	title: string;
	done: boolean;
};

export const taskFactory = Factory.define<Task>(({ sequence }) => ({
	id: `task-${sequence}`,
	title: `Task ${sequence}`,
	done: false,
}));
