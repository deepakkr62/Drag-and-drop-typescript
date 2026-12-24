/// <reference path="drag-drop.ts" />
/// <reference path="project-model.ts" />

namespace App {
  //project state management
  type Listener<T> = (items: T[]) => void;

  class State<T> {
    protected listeners: Listener<T>[] = [];

    addListener(listenerFn: Listener<T>) {
      this.listeners.push(listenerFn);
    }
  }
  class ProjectState extends State<Project> {
    private projects: Project[] = [];
    private static instance: ProjectState;
    constructor() {
      super();
    }

    static getInstance() {
      if (this.instance) {
        return this.instance;
      }
      this.instance = new ProjectState();
      return this.instance;
    }

    addListener(listenerFn: Listener<Project>) {
      this.listeners.push(listenerFn);
    }

    addProject(title: string, description: string, numOfPeople: number) {
      const newProject = new Project(
        Math.random().toString(),
        title,
        description,
        numOfPeople,
        ProjectStatus.Active,
      );
      this.projects.push(newProject);
      this.updateListener();
    }
    moveProject(projectId: string, newStatus: ProjectStatus) {
      const project = this.projects.find((prj) => prj.id === projectId);
      if (project && project.status !== newStatus) {
        project.status = newStatus;
        this.updateListener();
      }
    }
    updateListener() {
      for (const listenerFn of this.listeners) {
        listenerFn(this.projects.slice());
      }
    }
  }
  const projectState = ProjectState.getInstance();

  //validate

  interface Validatable {
    value: string | number;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  }

  function validate(validatableInput: Validatable): boolean {
    let isValid = true;
    if (validatableInput.required) {
      isValid =
        isValid && validatableInput.value.toString().trim().length !== 0;
    }
    if (
      validatableInput.minLength != null &&
      typeof validatableInput.value === "string"
    ) {
      isValid =
        isValid && validatableInput.value.length >= validatableInput.minLength;
    }
    if (
      validatableInput.maxLength != null &&
      typeof validatableInput.value === "string"
    ) {
      isValid =
        isValid && validatableInput.value.length <= validatableInput.maxLength;
    }
    if (
      validatableInput.min != null &&
      typeof validatableInput.value === "number"
    ) {
      isValid = isValid && +validatableInput.value >= validatableInput.min;
    }
    if (
      validatableInput.max != null &&
      typeof validatableInput.value === "number"
    ) {
      isValid = isValid && +validatableInput.value <= validatableInput.max;
    }

    return isValid;
  }
  //autobind function decorator
  function autobind(_: any, _2: string, descriptor: PropertyDescriptor) {
    const Orignalmethod = descriptor.value;
    const newDescriptor: PropertyDescriptor = {
      configurable: true,
      get() {
        const boundFn = Orignalmethod.bind(this);
        return boundFn;
      },
    };
    return newDescriptor;
  }

  //Component base class

  abstract class Component<T extends HTMLElement, U extends HTMLElement> {
    templateElement: HTMLTemplateElement;
    hostElement: T;
    Element: U;

    constructor(
      templateId: string,
      hostElementId: string,
      insertAtStart: boolean,
      newElementId?: string,
    ) {
      this.templateElement = document.getElementById(
        templateId,
      )! as HTMLTemplateElement;
      this.hostElement = document.getElementById(hostElementId)! as T;
      const importedNode = document.importNode(
        this.templateElement.content,
        true,
      );
      this.Element = importedNode.firstElementChild as U;
      if (newElementId) {
        this.Element.id = newElementId;
      }
      this.attach(insertAtStart);
    }
    private attach(insertAtBeginning: boolean) {
      this.hostElement.insertAdjacentElement(
        insertAtBeginning ? "afterbegin" : "beforeend",
        this.Element,
      );
    }
    abstract configure(): void;
    abstract renderContent(): void;
  }

  class ProjectItem
    extends Component<HTMLUListElement, HTMLLIElement>
    implements Draggable
  {
    private project: Project;
    get persons() {
      if (this.project.people === 1) {
        return "1 person";
      } else {
        return `${this.project.people} persons`;
      }
    }
    constructor(hostId: string, project: Project) {
      super("single-project", hostId, false, project.id);
      this.project = project;
      this.configure();
      this.renderContent();
    }
    @autobind
    dragStartHandler(event: DragEvent): void {
      event.dataTransfer!.setData("text/plain", this.project.id);
      event.dataTransfer!.effectAllowed = "move";
    }
    @autobind
    dragEndHandler(_: DragEvent): void {
      console.log("dragEnd");
    }
    configure() {
      this.Element.addEventListener("dragstart", this.dragStartHandler);
      this.Element.addEventListener("dragend", this.dragEndHandler);
    }
    renderContent() {
      this.Element.querySelector("h2")!.textContent = this.project.title;
      this.Element.querySelector("h3")!.textContent =
        this.persons + " assigned";
      this.Element.querySelector("p")!.textContent = this.project.description;
    }
  }

  class ProjectList
    extends Component<HTMLDivElement, HTMLElement>
    implements DragTarget
  {
    assignedProjects: Project[] = [];

    constructor(private type: "active" | "finished") {
      super("project-list", "app", false, `${type}-projects`);
      this.assignedProjects = [];
      this.configure();
      this.renderContent();
    }

    @autobind
    dragOverHandler(event: DragEvent): void {
      if (event.dataTransfer && event.dataTransfer.types[0] === "text/plain") {
        event.preventDefault();
        const listEl = this.Element.querySelector("ul")!;
        listEl.classList.add("droppable");
      }
    }

    @autobind
    dropHandler(event: DragEvent): void {
      const prjId = event.dataTransfer!.getData("text/plain");
      projectState.moveProject(
        prjId,
        this.type === "active" ? ProjectStatus.Active : ProjectStatus.Finished,
      );
    }

    @autobind
    dragLeaveHandler(_: DragEvent): void {
      const listEl = this.Element.querySelector("ul")!;
      listEl.classList.remove("droppable");
    }

    configure() {
      this.Element.addEventListener("dragover", this.dragOverHandler);
      this.Element.addEventListener("dragleave", this.dragLeaveHandler);
      this.Element.addEventListener("drop", this.dropHandler);
      projectState.addListener((projects: Project[]) => {
        const relevantProjects = projects.filter((prj) => {
          if (this.type === "active") {
            return prj.status === ProjectStatus.Active;
          }
          return prj.status === ProjectStatus.Finished;
        });
        this.assignedProjects = relevantProjects;
        this.renderProjects();
      });
    }

    private renderProjects() {
      const listEl = document.getElementById(
        `${this.type}-projects-list`,
      )! as HTMLUListElement;
      listEl.innerHTML = "";
      for (const prjItem of this.assignedProjects) {
        new ProjectItem(this.Element.querySelector("ul")!.id, prjItem);
      }
    }
    renderContent() {
      const listId = `${this.type}-projects-list`;
      this.Element.querySelector("ul")!.id = listId;
      this.Element.querySelector("h2")!.textContent =
        this.type.toUpperCase() + " PROJECTS";
    }
  }

  //class ProjectInput
  class ProjectInput extends Component<HTMLDivElement, HTMLFormElement> {
    titleInputElement: HTMLInputElement;
    descriptionInputElement: HTMLInputElement;
    peopleInputElement: HTMLInputElement;
    constructor() {
      super("project-input", "app", true, "user-input");
      this.titleInputElement = this.Element.querySelector(
        "#title",
      )! as HTMLInputElement;
      this.descriptionInputElement = this.Element.querySelector(
        "#description",
      )! as HTMLInputElement;
      this.peopleInputElement = this.Element.querySelector(
        "#people",
      )! as HTMLInputElement;

      this.configure();
    }
    renderContent() {}
    private gatherInputValue(): [string, string, number] | void {
      const enterTitle = this.titleInputElement.value;
      const enterDescription = this.descriptionInputElement.value;
      const enterPeople = this.peopleInputElement.value;

      const titleValidatable: Validatable = {
        value: enterTitle,
        required: true,
      };
      const descriptionValidatable: Validatable = {
        value: enterDescription,
        required: true,
      };
      const peopleValidatable: Validatable = {
        value: +enterPeople,
        required: true,
        min: 1,
        max: 5,
      };

      if (
        !validate(titleValidatable) ||
        !validate(descriptionValidatable) ||
        !validate(peopleValidatable)
      ) {
        alert("Invalid input, please try again!");
        return;
      }
      return [enterTitle, enterDescription, +enterPeople];
    }

    private clearInput() {
      this.titleInputElement.value = "";
      this.descriptionInputElement.value = "";
      this.peopleInputElement.value = "";
    }
    @autobind
    private handleSubmit(e: Event) {
      e.preventDefault();
      const userInput = this.gatherInputValue();
      if (Array.isArray(userInput)) {
        const [title, desc, people] = userInput;
        projectState.addProject(title, desc, people);
        console.log(title, desc, people);
      }
      this.clearInput();
    }

    configure() {
      this.Element.addEventListener("submit", this.handleSubmit);
    }
  }

  new ProjectInput();
  new ProjectList("active");
  new ProjectList("finished");
}
