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
//class ProjectInput
class ProjectInput {
  templateElement: HTMLTemplateElement;
  hostElement: HTMLDivElement;
  Element: HTMLFormElement;
  titleInputElement: HTMLInputElement;
  descriptionInputElement: HTMLInputElement;
  peopleInputElement: HTMLInputElement;
  constructor() {
    this.templateElement = document.getElementById(
      "project-input",
    )! as HTMLTemplateElement;
    this.hostElement = document.getElementById("app")! as HTMLDivElement;
    const importedNode = document.importNode(
      this.templateElement.content,
      true,
    );

    this.Element = importedNode.firstElementChild as HTMLFormElement;
    this.Element.id = "user-input";
    this.titleInputElement = this.Element.querySelector(
      "#title",
    )! as HTMLInputElement;
    this.descriptionInputElement = this.Element.querySelector(
      "#description",
    )! as HTMLInputElement;
    this.peopleInputElement = this.Element.querySelector(
      "#people",
    )! as HTMLInputElement;

    this.config();
    this.attach();
  }

  private gatherInputValue(): [string, string, number] | void {
    const enterTitle = this.titleInputElement.value;
    const enterDescription = this.descriptionInputElement.value;
    const enterPeople = this.peopleInputElement.value;

    if (
      enterTitle.trim().length === 0 ||
      enterDescription.trim().length === 0 ||
      enterPeople.trim().length === 0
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
      console.log(title, desc, people);
    }
    this.clearInput();
  }

  private config() {
    this.Element.addEventListener("submit", this.handleSubmit);
  }

  private attach() {
    this.hostElement.insertAdjacentElement("afterbegin", this.Element);
  }
}

const prjInput = new ProjectInput();
