import {Skeleton} from 'nexter-ui-component'
const GetCount = (count) => {
    return Array.from({ length: count }, (_, index) => {
        return { id: index }; // Customize the object structure as needed
    });
};

export const Wkit_template_Skeleton = ({ count = 6 }) => {
    return (
        <>
            {
                Object.values(GetCount(count)).map((data, index) => {
                    return (
                        <div className="nxp-bg-default nxp-border-muted nxp-p-16 nxp-relative nxp-rounded-sm nxp-w-full"  key={index}>
                            <Skeleton className="nxp-w-full nxp-rounded-xxs nxp-mb-16" style={{ minHeight: 195}} />
                            <div className='nxp-flex-col-start nxp-gap-10'>
                                <Skeleton className="nxp-w-half nxp-rounded-xxs" style={{ height: 15}} />
                                <Skeleton className="nxp-w-full nxp-rounded-xxs" style={{ height: 20}} />
                            </div>
                        </div>
                    );
                })
            }
        </>
    );
}