const { Fragment, Component } = wp.element
const { Dropdown, ColorPicker, Tooltip, ColorPalette, Dashicon, TextControl, TabPanel, RangeControl, Popover } = wp.components
import { __ } from '@wordpress/i18n';

function nexter_defineProperty(obj, key, value) { if (key in obj) { Object.defineProperty(obj, key, { value: value, enumerable: true, configurable: true, writable: true }); } else { obj[key] = value; }  return obj; }

export const nexterfieldChange = ( defaultVal = undefined , value  = '', res = false , device = 'md' , field = false , unitcheck = false , urlCheck = false , selectRes = false ) => {
	if( defaultVal != undefined){
		if( res ){
			if(field){
				if( value[device] && defaultVal[device] ){
					if( value[device]['top'] !== defaultVal[device]['top'] || value[device]['right'] !== defaultVal[device]['right'] || value[device]['bottom'] !== defaultVal[device]['bottom'] || value[device]['left'] !== defaultVal[device]['left'] ){
						return ' nexter-field-changed'
					}
				}
			}else if( unitcheck ){
				if ( value['unit'] !== undefined && defaultVal['unit'] !== undefined) {
					if( ( value['unit'] !== defaultVal['unit'] ) || ( value[device] !== defaultVal[device] ) ){
						return ' nexter-field-changed'
					}
				}

				if( value[device] !== undefined  && defaultVal[device] !== undefined ){
					if( value[device] !== defaultVal[device] ){
						return ' nexter-field-changed'
					}	
				}

			}else if( selectRes ){
				if( value[device] !== defaultVal[device] ){
					return ' nexter-field-changed'
				}
			}else if( value[device] && defaultVal[device] && ( value[device] !== defaultVal[device] ) ){
				return ' nexter-field-changed'
			}
		}else if(urlCheck){	
			if ( ( defaultVal.url !== '' || typeof value.url !== 'undefined' ) && ( defaultVal.url !== value.url ) ) {
				return ' nexter-field-changed'
			}
		}else if(defaultVal != value){
			return ' nexter-field-changed'
		}
	}

	return ''
}

class Nexter_Range extends Component {
    constructor(props) {
        super(props)
        this.state = { current: '', device: 'md' }
    }
    handleSetDeviceType = (deviceType) => {
        this.setState({ deviceType });
    };

    _filterValue(type) {
        const { value, responsive, device } = this.props
        if (type == 'unit') {
            return value ? (value.unit || 'px') : 'px'
            } else {
            return value ? (responsive ? (value[device] || '') : value) : ''
        }
    }

    setSettings(val, type) {
        const { value, onChange, responsive, min, max, unit, device } = this.props
        
        let final = {}
        if (unit && (value && !value.hasOwnProperty('unit'))) { final = Object.assign({}, value, nexter_defineProperty({}, 'unit', 'px')) }
        if ((type === 'unit' || type === 'unitsm' || type === 'unitxs') && responsive) {
            final = Object.assign({}, value, nexter_defineProperty({}, type, val))
        }else {
            final = (responsive) ? Object.assign({}, value, final, nexter_defineProperty({}, device, val)) : val
            final = (final!="" && min) ? (final < min ? min : final) : (final < 0 ? 0 : final)
            final = max ? (final > max ? max : final) : (final > 1000 ? 1000 : final)
        }

        onChange(final)
        this.setState({ current: final })
    }

    _minMax(type) {
        let unit = this._filterValue('unit')
        if(type=='max' && unit=='%' ){
            return 100;
        }
        return (this.props[type] && this.props[type] != 0) ? ((unit == 'rem' || unit == 'em') ? Math.round(this.props[type] / 16) : this.props[type]) : 0
    }

    _steps() {
        let unit = this._filterValue('unit')
        if(unit == '%' ){
            return 0.5;
        }
        return (unit == 'rem' || unit == 'em') ? .1 : (this.props.step || 1)
    }

    updateDevice(updatedDevice) {
        let { value, onChange, device } = this.props
        if (typeof device !== 'undefined') {
            onChange({ ...value, device: updatedDevice })
        }
        this.setState({ device: updatedDevice })
    }

    render() {
        const { unit, label, responsive, device, onDeviceChange, separator, help , deviceAlign , cssFilter , value , diff} = this.props
        let responsiveDevice = responsive ? device ? device : this.state.device : window.nexterDevice
        const sep = (separator!='' && separator=='before') ? 'nexter-separator-before' : (separator!='' && separator=='after') ? 'nexter-separator-after' : '';

        let UnitResponsive = 'unit';
        let UnitValue = ( this.props.value && this.props.value.unit) ? this.props.value.unit : '';
        if(responsive && device){
            if(device != 'md'){
                UnitResponsive = 'unit'+device;
                UnitValue = (this.props.value) ? (this.props.value[UnitResponsive] || UnitValue) : UnitValue
            }
        }
        let updatedUnit;
        if(unit){
            if ( typeof unit === 'object') {
                updatedUnit = unit;
            } else {
                updatedUnit = ['px', 'em', '%'];
            }    
        }
       
        let uid = 'id-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
       
        if( !cssFilter ){
            var percentage = (this._filterValue() - this._minMax('min')) / (this._minMax('max') - this._minMax('min')) * 100,
            trackColor = '.nexter-input-range.'+uid+' input[type=range]::-webkit-slider-runnable-track{ background: linear-gradient( to right, #162D9E '+percentage+'%, #E7E7F6 '+(percentage)+'% ) !important;} .nexter-input-range.'+uid+' input[type=range]::-moz-range-track{ background: linear-gradient( to right, #162D9E '+percentage+'%, #E7E7F6 '+(percentage)+'% ) !important;} ';
        }

        return (
        <div className={'nexter-field-range nexter-field ' + (responsive ? 'nexter-responsive' : '') +' '+ (sep ? sep : '')}>
                {(label || unit || responsive) &&
                    <div className="nexter-d-flex nexter-align-center">
                        {label &&
                            <label className={ nexterfieldChange( diff , value , responsive , device , false , true  ) } htmlFor={'input'}>
                                {label}
                            </label>
                        }
                    </div>
                }

                <div className="nxp-field-child">
                    <div className={"nexter-input-range "+ uid}>
                    <Fragment>
                        <input
                            type="range"
                            min={this._minMax('min')}
                            max={this._minMax('max')}
                            value={this._filterValue()}
                            step={this._steps()}
                            onChange={e => this.setSettings(this._filterValue() == e.target.value ? '' : e.target.value, 'range')}
                        />

                        <input type="number" step={this._steps()} onChange={v => this.setSettings(v.target.value, 'range')} value={this._filterValue() + (this.props.suffix ? this.props.suffix : '')} {...(this.props.suffix && { disabled: true })} />
                    </Fragment>
                    {( this._filterValue() && trackColor )&&
                        <style>{ trackColor }</style>
                    }
                    </div>
                </div>
            </div>
        )
    }
}

export default {Nexter_Range}