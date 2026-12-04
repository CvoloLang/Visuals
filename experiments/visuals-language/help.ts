export interface HelpEntry {
    signature: string;
    description: string;
}

export const builtinHelp: Record<string, HelpEntry> = {
    sin: {signature:'sin(angle)',description:'Returns the sine of an angle in radians.'},
    cos: {signature:'cos(angle)',description:'Returns the cosine of an angle in radians.'},
    sqrt: {signature:'sqrt(value)',description:'Returns the square root of a nonnegative number.'},
    abs: {signature:'abs(value)',description:'Returns the absolute value of a number.'},
    pow: {signature:'pow(base, exponent)',description:'Raises a number to a power. The result must be finite and within the safe numeric range.'},
    min: {signature:'min(a, b)',description:'Returns the smaller of two numbers.'},
    max: {signature:'max(a, b)',description:'Returns the larger of two numbers.'},
    linspace: {signature:'linspace(start, end, count)',description:'Creates evenly spaced numeric samples including both endpoints. Requires end > start and an integer count from 2 to 64.'},
    sum: {signature:'sum(values)',description:'Returns the sum of a numeric array.'},
    length: {signature:'length(value)',description:'Returns the length of an array or string.'},
    at: {signature:'at(values, index)',description:'Returns an array element at a zero-based integer index. Out-of-range indices are errors.'},
    slice: {signature:'slice(values, start, end)',description:'Returns a subarray from start (inclusive) to end (exclusive). Both indices must be within the array bounds.'},
    concat: {signature:'concat(...)',description:'Concatenates evaluated values into text.'},
    formatNumber: {signature:'formatNumber(value, digits?)',description:'Formats a number as text. Optional precision must be a literal integer from 0 to 6. Example: `formatNumber(3.14159, 2)`.'}
};

export const propertyHelp: Record<string, string> = {
    width:'Width in diagram units. Valid range depends on the element.',
    height:'Height in diagram units. Valid range depends on the element.',
    gap:'Spacing between children.',
    align:'Alignment of children: "start", "center" or "end".',
    title:'Visible title.',
    text:'Visible text.',
    code:'Text displayed as a code or metric value.',
    description:'Additional element description.',
    columns:'Number of grid columns.',
    tone:'Semantic visual tone.',
    action:'ID of the action triggered by activating the element.',
    pressed:'Boolean pressed state.',
    style:'Local visual properties supplied as an object.',
    styleRef:'Name of a reusable style.',
    fill:'Fill color.',
    stroke:'Stroke color.',
    color:'Visual color.',
    radius:'Corner radius.',
    strokeWidth:'Width of the outline.',
    fillOpacity:'Fill opacity from 0 to 1.',
    strokeOpacity:'Stroke opacity from 0 to 1.',
    dashed:'Whether the outline is dashed.',
    xValues:'Horizontal-axis samples or categories.',
    yDomain:'Fixed vertical-axis range [min, max].',
    showPoints:'Whether to show sample markers on a line or area chart.',
    interpolation:'Line interpolation: "linear" or "smooth".',
    values:'Numeric samples of a chart series.',
    latex:'LaTeX formula source.',
    points:'Array of coordinate pairs or objects containing x and y.'
};

export const keywordHelp: Record<string, string> = {
    diagram:'Declares a diagram containing controls, computed values and one root visual.',
    slider:'Declares an interactive numeric control with an initial value and range.',
    toggle:'Declares an interactive boolean control.',
    val:'Declares a computed value evaluated from diagram state.',
    component:'Declares a reusable visual subtree with parameters.',
    use:'Instantiates a component with arguments and a unique instance ID.',
    style:'Declares a reusable named visual style.',
    action:'Declares a state update triggered by user interaction.',
    when:'Enables an action only when its condition is true.',
    reset:'Restores a control to its initial value.',
    in:'Introduces the minimum and maximum of a slider.',
    step:'Sets the slider increment.',
    rate:'Sets the slider playback rate.',
    canvas:'Container with explicit coordinates.',
    row:'Horizontal layout.',
    column:'Vertical layout.',
    group:'Groups visual elements.',
    grid:'Grid layout.',
    node:'Labeled visual node.',
    text:'Text element.',
    metric:'Displays a title and a value.',
    math:'Displays a supported LaTeX formula.',
    rect:'Rectangle shape.',
    circle:'Circle shape.',
    line:'Line geometry or line chart variant.',
    chart:'Displays data using the specified chart variant.',
    series:'Declares a chart data series.',
    map:'Transforms each array item using a lambda expression.'
};

export function helpMarkdown(signature: string, description: string): string {
    return '\x60'+signature+'\x60\n\n'+description;
}
