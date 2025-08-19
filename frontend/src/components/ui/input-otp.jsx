import {unstable_OneTimePasswordField as OneTimePasswordField} from "radix-ui"
import {useState} from "react";

const InputOtp = ({onChange,length = 6}) => {
    const [otpValues,setOtpValues] = useState(Array(length).fill(""))
    const handleInputChange = (index,value) =>{
        const updatedValues = [...otpValues]
        updatedValues[index] = value
        setOtpValues(updatedValues)
        onChange(updatedValues.join(""));
    }
    return (
        <OneTimePasswordField.Root autoSubmit  onValueChange={onChange} className={'flex items-center justify-between space-x-1'}>
            {Array.from({length}).map((_,i) => (
                <OneTimePasswordField.Input
                    key={i}
                    value={otpValues[i]}
                    onChange={(ev) => handleInputChange(i,ev.target.value)}
                    className={'w-6 h-8 border-[1px] border-[#090415] bg-[#090415]/20 otp-input  text-center rounded-sm inline-flex shadow-lg  items-center justify-center'} />
            ))}
            <OneTimePasswordField.HiddenInput value={otpValues.join("")}/>

        </OneTimePasswordField.Root>
    )
}
export {InputOtp}