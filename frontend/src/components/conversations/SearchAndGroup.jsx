import React from 'react';
import {Search} from "lucide-react";
import {Input} from "../ui/input.jsx";
import CreateGroupDialog from "../util-components/CreateGroupDialog.jsx";

function SearchAndGroup({setSearchQuery}) {
    return (
        <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-4 h-4"/>
            <Input
                placeholder="Search Conversations"
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20 transition-colors"
            />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <CreateGroupDialog/>
            </div>
        </div>

    );
}

export default SearchAndGroup;