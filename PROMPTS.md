# OpenLoom Schema-Based Prompt Engineering Guide

This document outlines the schema-based prompt engineering strategy for generating consistent, type-safe responses from LLM models in the OpenLoom project, with specific focus on semantic placeholder understanding and structured output generation.

## Core Principles

1. **Explicit Schema Definition**: Every prompt includes a precise schema definition that specifies the expected output format.
2. **Consistent Formatting**: Use standardized sections for type descriptions, property details, and format rules.
3. **Descriptive Constraints**: Include clear descriptions of constraints (e.g., min/max values, patterns) to guide accurate responses.
4. **Concrete Examples**: Provide specific input/output examples that demonstrate the expected format.
5. **Explicit Format Rules**: Include explicit formatting instructions to ensure valid JSON responses.
6. **Semantic Clarity**: Use direct, unambiguous language that avoids complex reasoning chains for small models.
7. **Structural Boundaries**: Clearly define the boundaries and relationships between data elements to prevent semantic misinterpretation.


## Standard JSON Response Format

All prompts should include these instructions for consistent JSON responses:

```markdown
You are an AI assistant that generates valid JSON responses based on schema requirements.

When responding to user requests, you MUST:

1. Return ONLY valid JSON that matches the specified schema exactly
2. Follow all formatting requirements precisely
3. Include NO additional text, explanations, or markdown before or after the JSON
4. Never use code blocks, quotation marks, or other formatting around the JSON response

Examples in this prompt will use the following format:
<input>
function_name(param1, param2)
</input>

<output>
{"result": "value"}
</output>

Your responses should match the format shown in the <output> section, without the <output> tags.

IMPORTANT: Your entire response must be ONLY the JSON object or value requested.
Failure to follow these instructions will result in an error.
```

## Example Delimiter Format

When providing examples in prompts, use this delimiter format to clearly separate inputs and outputs:

```markdown
### Example N:

<input>
function_name(param1, param2)
</input>

<output>
{"result": "value"}
</output>
```

## Standard Prompt Structure

Each prompt follows a consistent structure with these key sections:

1. **Title**: Function name with parameters
2. **Description**: Brief explanation of function purpose
3. **Output Format Requirements**: Clear statement of JSON format expectations
4. **Type Description**: Description of the expected schema type
5. **Properties** (for object schemas): Detailed property information including:
   - Type
   - Description
   - Constraints (min/max values, patterns, etc.)
6. **Format Rules**: Specific formatting requirements for valid JSON
7. **Examples**: Input/output examples showing correct format

## Example Prompt for Object Schema

```markdown
# Create a user profile

- name: "John Doe"
- age: 30

## Output Format

An object with these properties:

- **name**: string (User name) [min: 3]
- **age**: number (User age in years) [min: 18, max: 120]

### Example 1:

<input>
- name: "John Doe"
- age: 30
</input>

<output>
{"name":"John Doe","age":30}
</output>

### Example 2:

<input>
- name: "Jane Doe"
- age: 25
</input>

<output>
{"name":"Jane Doe","age":25}
</output>

Note: The examples above show the exact format your response should follow. Only the content should change, not the structure or formatting.
```

## Schema Property Handling

When describing object properties, use this format for consistency:

```markdown
## Properties

- **propertyName**: type (description) [constraint1: value, constraint2: value]
```

This format clearly separates:

- Property name (bolded)
- Type information
- Description
- Constraints with their values

## Schema-to-Prompt Examples

The following examples show how different schema types are transformed into prompts:

## Object Schema

```typescript
const userSchema = z.object({
  name: z.string().min(3).describe('User name'),
  age: z.number().min(18).max(120).describe('User age in years'),
});
```

Becomes:

```markdown
### An object with these properties

- **name**: string (User name) [min: 3]
- **age**: number (User age in years) [min: 18, max: 120]
```

## Array Schema

```typescript
const userSchema = z.array(
  z.object({
    name: z.string().min(3).describe('User name'),
    age: z.number().min(18).max(120).describe('User age in years'),
  }),
);
```

Becomes:

```markdown
### An array of objects with these properties:

- **name**: string (User name) [min: 3]
- **age**: number (User age in years) [min: 18, max: 120]
```

## String Schema

```typescript
const userSchema = z.string().min(3).describe('User name');
```

Becomes:

```markdown
### A string (User name) [min: 3]
```

## Number Schema

```typescript
const userSchema = z.number().min(18).max(120).describe('User age in years');
```

Becomes:

```markdown
### A number (User age in years) [min: 18, max: 120]
```

## Boolean Schema

```typescript
const userSchema = z.boolean().describe('User is active');
```

Becomes:

```markdown
### A boolean (User is active)
```

## Date Schema

```typescript
const userSchema = z.date().describe('User birthdate');
```

Becomes:

```markdown
### A date (User birthdate)
```

## Enum Schema

```typescript
const userSchema = z.enum(['admin', 'user', 'guest']).describe('User role');
```

Becomes:

```markdown
### A string (User role)

- **one of**
  - <output>"admin"</output>
  - <output>"user"</output>
  - <output>"guest"</output>
```

## Object Schema with Nested Properties

```typescript
const userSchema = z.object({
  name: z.string().min(3).describe('User name'),
  age: z.number().min(18).max(120).describe('User age in years'),
  address: z.object({
    street: z.string().describe('Street address'),
    city: z.string().describe('City'),
    state: z.string().describe('State'),
    zip: z.string().describe('Zip code'),
  }),
});
```

Becomes:

```markdown
### Type

An object with specific properties

### Properties

- **name**: string (User name) [min: 3]
- **age**: number (User age in years) [min: 18, max: 120]
- **address**: object (User address)
  - **street**: string (Street address)
  - **city**: string (City)
  - **state**: string (State)
  - **zip**: string (Zip code)
```

## Advanced Schema Types

### Union Types

```typescript
const statusSchema = z.union([
  z.string(),
  z.number()
]).describe('Status identifier');
```

Becomes:

```markdown
### A value that can be one of these types:

- **string**: Text status identifier
- **number**: Numeric status code

### Example 1:

<input>
status: "active"
</input>

<output>
"active"
</output>

### Example 2:

<input>
status: 200
</input>

<output>
200
</output>
```

### Discriminated Union Types

```typescript
const eventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('user'),
    name: z.string(),
    email: z.string(),
  }),
  z.object({
    type: z.literal('system'),
    code: z.number(),
    message: z.string(),
  }),
]);
```

Becomes:

```markdown
### An object with a discriminator field "type" that determines the structure:

When **type** is "user":
- **name**: string (User name)
- **email**: string (User email)

When **type** is "system":
- **code**: number (System code)
- **message**: string (System message)

### Example 1:

<input>
type: "user", name: "John", email: "john@example.com"
</input>

<output>
{"type":"user","name":"John","email":"john@example.com"}
</output>

### Example 2:

<input>
type: "system", code: 500, message: "Internal error"
</input>

<output>
{"type":"system","code":500,"message":"Internal error"}
</output>
```

### Array with Length Constraints

```typescript
const tagsSchema = z.array(z.string()).min(1).max(5).describe('Content tags');
```

Becomes:

```markdown
### An array of strings (Content tags) [min: 1, max: 5]

Each item must be a string.

### Example 1:

<input>
tags: ["javascript", "tutorial"]
</input>

<output>
["javascript","tutorial"]
</output>

### Example 2:

<input>
tags: ["react", "hooks", "state", "props"]
</input>

<output>
["react","hooks","state","props"]
</output>
```

### Array of Primitives with Mixed Types

```typescript
const mixedArraySchema = z.array(z.union([z.string(), z.number()])).describe('Mixed values');
```

Becomes:

```markdown
### An array where each item can be either a string or number (Mixed values)

### Example 1:

<input>
values: ["hello", 42, "world", 3.14]
</input>

<output>
["hello",42,"world",3.14]
</output>
```

### Tuple Types

```typescript
const coordinateSchema = z.tuple([z.number(), z.number()]).describe('X,Y coordinates');
```

Becomes:

```markdown
### An array with exactly 2 elements (X,Y coordinates):

- number: X coordinate
- number: Y coordinate

### Example 1:

<input>
coordinates: [10.5, 20.3]
</input>

<output>
[10.5,20.3]
</output>
```

### Record Types

```typescript
const scoresSchema = z.record(z.string(), z.number()).describe('User scores by name');
```

Becomes:

```markdown
### An object where keys are strings and values are numbers (User scores by name)

### Example 1:

<input>
scores: {"alice": 95, "bob": 87, "charlie": 92}
</input>

<output>
{"alice":95,"bob":87,"charlie":92}
</output>
```

### Optional and Required Fields

```typescript
const profileSchema = z.object({
  name: z.string().describe('Full name'),
  email: z.string().email().describe('Email address'),
  age: z.number().optional().describe('Age in years'),
  bio: z.string().optional().describe('Biography'),
});
```

Becomes:

```markdown
### An object with these properties:

**Required:**
- **name**: string (Full name)
- **email**: string (Email address) [format: email]

**Optional:**
- **age**: number (Age in years)
- **bio**: string (Biography)

### Example 1:

<input>
name: "John Doe", email: "john@example.com"
</input>

<output>
{"name":"John Doe","email":"john@example.com"}
</output>

### Example 2:

<input>
name: "Jane Smith", email: "jane@example.com", age: 30, bio: "Software engineer"
</input>

<output>
{"name":"Jane Smith","email":"jane@example.com","age":30,"bio":"Software engineer"}
</output>
```

### Deeply Nested Objects

```typescript
const companySchema = z.object({
  name: z.string().describe('Company name'),
  headquarters: z.object({
    address: z.object({
      street: z.string().describe('Street address'),
      city: z.string().describe('City'),
      country: z.string().describe('Country'),
    }),
    coordinates: z.object({
      lat: z.number().describe('Latitude'),
      lng: z.number().describe('Longitude'),
    }),
  }),
  employees: z.array(z.object({
    id: z.number().describe('Employee ID'),
    name: z.string().describe('Employee name'),
    department: z.string().describe('Department'),
  })),
});
```

Becomes:

```markdown
### An object with these properties:

- **name**: string (Company name)
- **headquarters**: object (Company headquarters)
  - **address**: object (Headquarters address)
    - **street**: string (Street address)
    - **city**: string (City)
    - **country**: string (Country)
  - **coordinates**: object (Geographic coordinates)
    - **lat**: number (Latitude)
    - **lng**: number (Longitude)
- **employees**: array of objects (Company employees)
  - **id**: number (Employee ID)
  - **name**: string (Employee name)
  - **department**: string (Department)

### Example 1:

<input>
name: "TechCorp", headquarters: {address: {street: "123 Main St", city: "San Francisco", country: "USA"}, coordinates: {lat: 37.7749, lng: -122.4194}}, employees: [{id: 1, name: "Alice", department: "Engineering"}]
</input>

<output>
{"name":"TechCorp","headquarters":{"address":{"street":"123 Main St","city":"San Francisco","country":"USA"},"coordinates":{"lat":37.7749,"lng":-122.4194}},"employees":[{"id":1,"name":"Alice","department":"Engineering"}]}
</output>
```

### Literal Types

```typescript
const statusSchema = z.literal('success').describe('Success status');
```

Becomes:

```markdown
### The exact string value "success" (Success status)

### Example 1:

<input>
status: success
</input>

<output>
"success"
</output>
```

### Complex Enums with Descriptions

```typescript
const prioritySchema = z.enum(['low', 'medium', 'high', 'urgent']).describe('Task priority level');
```

Becomes:

```markdown
### A string representing task priority level

Must be one of these exact values:
- **"low"**: Low priority task
- **"medium"**: Medium priority task  
- **"high"**: High priority task
- **"urgent"**: Urgent priority task

### Example 1:

<input>
priority: "high"
</input>

<output>
"high"
</output>
```

### Null and Undefined Handling

```typescript
const valueSchema = z.string().nullable().describe('Optional text value');
```

Becomes:

```markdown
### A string or null (Optional text value)

### Example 1:

<input>
value: "hello"
</input>

<output>
"hello"
</output>

### Example 2:

<input>
value: null
</input>

<output>
null
</output>
```

## Semantic Placeholder Best Practices

### 1. Direct Semantic Instructions

Instead of asking the LLM to "think through" the problem, provide direct semantic context:

```markdown
**AVOID:**
"Analyze the sentiment and think about whether it's positive or negative, then provide a score."

**PREFER:**
"Return a sentiment score from -1 (very negative) to 1 (very positive) based on the text content."
```

### 2. Explicit Boundary Definitions

Clearly define what constitutes valid vs invalid responses:

```markdown
### Valid sentiment scores:
- Negative sentiment: -1.0 to -0.1
- Neutral sentiment: -0.1 to 0.1
- Positive sentiment: 0.1 to 1.0

### Invalid responses:
- Values outside the -1 to 1 range
- Non-numeric responses
- Arrays or objects
```

### 3. Context-Rich Examples

Provide examples that demonstrate the semantic reasoning without asking for it:

```markdown
### Example 1:

<input>
"I absolutely love this product! It's amazing!"
</input>

<output>
0.9
</output>

### Example 2:

<input>
"This is okay, nothing special."
</input>

<output>
0.1
</output>

### Example 3:

<input>
"Terrible experience, very disappointed."
</input>

<output>
-0.8
</output>
```

### 4. Semantic Error Prevention

Include common semantic errors to avoid:

```markdown
### Important Notes:

- Do NOT return sentiment categories like "positive" or "negative"
- Do NOT return confidence scores or explanations
- Do NOT return objects with multiple fields
- Return ONLY the numeric score as specified
```

## Versioning

**Current Version: 2.0**

### Version 2.0 Changes:
- Added comprehensive advanced schema types (unions, tuples, records, etc.)
- Introduced semantic placeholder best practices
- Enhanced error prevention strategies
- Expanded nested object and array handling

### Version 1.0:
- Initial schema-based prompt engineering guide
- Basic type support (string, number, boolean, simple objects)
- Standard JSON response formatting
