1) What is the difference between var, let, and const?

In JavaScript, var is the old way of declaring variables. It’s either global or function-scoped, which often causes bugs because the variable can be accessed outside the block you thought it belonged to.

let was introduced in ES6 and is block-scoped, meaning it only exists inside the {} where you declared it. You can reassign it, but you can’t redeclare it in the same scope.

const is also block-scoped, but once you assign a value to it, you can’t reassign the variable itself. However, if it’s an object or array, you can still change the properties or items inside.

2) What is the difference between map(), forEach(), and filter()?

map() goes through an array and returns a brand new array with the results. For example, you can use it to double every number in an array.

forEach() just runs a function for each item but doesn’t return anything useful. It’s mainly used for side effects like printing to the console.

filter() is used when you want to keep only certain elements from an array that meet a condition, and it gives you a new array with just those elements.

3) What are arrow functions in ES6?

Arrow functions are a shorter way of writing functions. For example:

const add = (a, b) => a + b;


They also behave differently with this. Unlike normal functions, arrow functions don’t create their own this value. Instead, they use this from the place where they were written. This makes them very handy in callbacks and when working with objects or classes.

4) How does destructuring assignment work in ES6?

Destructuring is just a shortcut to pull values out of arrays or objects. Instead of writing:

const person = { name: "Rifat", age: 24 };
const name = person.name;
const age = person.age;


You can simply write:

const { name, age } = person;


This makes the code shorter and easier to read. You can also use it with arrays like:

const [a, b] = [1, 2]; // a=1, b=2

5) Explain template literals in ES6. How are they different from string concatenation?

Template literals are strings written with backticks (`). The cool thing is you can put variables and expressions directly inside them using ${ }. You can also write multi-line strings without using \n.

For example:

const name = "Rifat";
console.log(`Hello, ${name}! Welcome.`);


This is much cleaner compared to old-style concatenation:

console.log("Hello, " + name + "! Welcome.");


So the difference is mainly readability and flexibility — template literals are easier and more powerful.