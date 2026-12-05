import { AbstractFormatter, Formatting } from 'langium/lsp';
import type { AstNode } from 'langium';

/** Format the parsed syntax tree, without reconstructing source literals or
 * comments. Langium refuses full-document formatting on invalid syntax. */
export class VisualsFormatter extends AbstractFormatter {
    protected override format(node: AstNode): void {
        const formatter = this.getNodeFormatter(node);
        if (['Diagram','Style','Element','Series','Slice','Interval','Action','Connection','ObjectLiteral','Component','ControlDeclaration'].includes(node.$type)) {
            const open = formatter.keyword('{');
            const close = formatter.keyword('}');
            open.prepend(Formatting.newLine());
            close.prepend(Formatting.newLine());
            formatter.interior(open,close).prepend(Formatting.indent());
        }
        formatter.keywords('=', '+=', '-=', '->', '=>', '==', '!=', '<', '>', '<=', '>=', '&&', '||', '?').surround(Formatting.oneSpace());
        formatter.keywords(';', ',', ')', ']', '.', '..').prepend(Formatting.noSpace());
        formatter.keywords('(', '[' , '.', '..').append(Formatting.noSpace());
        formatter.keyword(',').append(Formatting.oneSpace());
        if (['Element','ReferenceOrCall','MapExpression','Component','Instance'].includes(node.$type)) {
            formatter.keyword('(').prepend(Formatting.noSpace());
        }
        if (node.$type === 'IndexExpression') {
            formatter.keyword('[').prepend(Formatting.noSpace());
        }
        if (node.$type === 'Binary') {
            formatter.keywords('+','-','*','/','%').surround(Formatting.oneSpace());
        }
        if (node.$type === 'Negation' || node.$type === 'LogicalNot') {
            formatter.keywords('-','!').append(Formatting.noSpace());
        }
        if (['ConditionalExpression','Element','ListControl','NamedArgument','ControlDeclaration'].includes(node.$type)) {
            formatter.keyword(':').surround(Formatting.oneSpace());
        }
    }
}
