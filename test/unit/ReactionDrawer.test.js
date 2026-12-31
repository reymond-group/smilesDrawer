import {describe, it, expect} from 'vitest';
import {createJSDOM}          from '../helpers';

import ReactionDrawer from '../../src/ReactionDrawer.ts';
import ReactionParser from '../../src/ReactionParser.ts';

function reagentText(reagents) {
    createJSDOM();

    const drawer = new ReactionDrawer();
    const svg    = drawer.draw(ReactionParser.parse(`CCO>${reagents}>CC=O`), null);
    const lines  = [...svg.querySelectorAll('.text tspan')].map(tspan => tspan.textContent);

    return lines.join(' ').trim();
}

describe('ReactionDrawer', () => {
    it('should write reagent formulas with subscripts', () => {
        expect(reagentText('OS(=O)(=O)O')).toEqual('H₂O₄S');
    });

    it('should not write the numbers in reagent names as subscripts', () => {
        expect(reagentText('ClCCCl')).toEqual('1,2-dichloroethane');
        expect(reagentText('ClCCCl.OS(=O)(=O)O')).toEqual('1,2-dichloroethane, H₂O₄S');
    });

    it('should write the formula of a reagent with rings', () => {
        expect(reagentText('C1CCNC1')).toEqual('C₄H₉N');
    });

    it('should use the common names of reagents with rings', () => {
        expect(reagentText('c1ccccc1')).toEqual('benzene');
        expect(reagentText('Cc1ccccc1')).toEqual('toluene');
        expect(reagentText('c1ccncc1')).toEqual('pyridine');
        expect(reagentText('C1CCCCC1')).toEqual('cyclohexane');
        expect(reagentText('CN1CCCC1=O')).toEqual('NMP');
    });
});
